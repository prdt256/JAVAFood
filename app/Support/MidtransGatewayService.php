<?php

namespace App\Support;

use App\Models\Transaction;
use App\Models\User;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

class MidtransGatewayService
{
    public static function serverKey(): string
    {
        return trim((string) config('services.midtrans.server_key', ''));
    }

    public static function clientKey(): string
    {
        return trim((string) config('services.midtrans.client_key', ''));
    }

    public static function isProduction(): bool
    {
        return (bool) config('services.midtrans.is_production', false);
    }

    /**
     * Optional comma-separated list of Snap payment channel codes from MIDTRANS_ENABLED_PAYMENTS
     * (e.g. "other_qris,gopay,bca_va,bni_va,bri_va,echannel"). Empty = follow Midtrans Dashboard settings.
     *
     * @return list<string>
     */
    public static function enabledPayments(): array
    {
        $raw = trim((string) config('services.midtrans.enabled_payments', ''));
        if ($raw === '') {
            return [];
        }

        return array_values(array_filter(array_map(
            static fn (string $channel) => strtolower(trim($channel)),
            explode(',', $raw)
        )));
    }

    public static function isConfigured(): bool
    {
        $server = self::serverKey();
        $client = self::clientKey();

        if ($server === '' || $client === '') {
            return false;
        }

        if (str_contains($server, '...') || str_contains($client, '...')) {
            return false;
        }

        return true;
    }

    public static function snapBaseUrl(): string
    {
        return self::isProduction()
            ? 'https://app.midtrans.com'
            : 'https://app.sandbox.midtrans.com';
    }

    public static function apiBaseUrl(): string
    {
        return self::isProduction()
            ? 'https://api.midtrans.com'
            : 'https://api.sandbox.midtrans.com';
    }

    public static function snapJsUrl(): string
    {
        return self::snapBaseUrl() . '/snap/snap.js';
    }

    /**
     * Request a Snap transaction token from Midtrans API.
     */
    public static function createSnapToken(Transaction $transaction, User $user, string $itemName, string $finishUrl): ?string
    {
        if (! self::isConfigured()) {
            return null;
        }

        $grossAmount = max(1000, (int) round((float) $transaction->amount));

        $payload = [
            'transaction_details' => [
                'order_id' => $transaction->order_id,
                'gross_amount' => $grossAmount,
            ],
            'item_details' => [
                [
                    'id' => (string) ($transaction->package_key ?: $transaction->type),
                    'price' => $grossAmount,
                    'quantity' => 1,
                    'name' => mb_substr($itemName, 0, 50),
                ],
            ],
            'customer_details' => [
                'first_name' => mb_substr((string) ($user->name ?: 'Pengguna JAVAFood'), 0, 50),
                'email' => (string) ($user->email ?: 'customer@javafood.my.id'),
            ],
            'callbacks' => [
                'finish' => $finishUrl,
            ],
        ];

        $enabledPayments = self::enabledPayments();
        if ($enabledPayments !== []) {
            $payload['enabled_payments'] = $enabledPayments;
        }

        try {
            $response = Http::timeout(12)
                ->withBasicAuth(self::serverKey(), '')
                ->acceptJson()
                ->post(self::snapBaseUrl() . '/snap/v1/transactions', $payload);

            if ($response->successful()) {
                $token = $response->json('token');
                if (is_string($token) && $token !== '') {
                    return $token;
                }
            }

            Log::warning('Midtrans Snap token creation failed', [
                'order_id' => $transaction->order_id,
                'status' => $response->status(),
                'body' => $response->body(),
            ]);
        } catch (\Throwable $e) {
            Log::error('Midtrans Snap token request error: ' . $e->getMessage(), [
                'order_id' => $transaction->order_id,
            ]);
        }

        return null;
    }

    /**
     * Verify Midtrans SHA-512 webhook signature:
     * SHA512(order_id + status_code + gross_amount + server_key)
     */
    public static function verifySignature(
        string $orderId,
        string $statusCode,
        string $grossAmount,
        string $signatureKey
    ): bool {
        $serverKey = self::serverKey();
        if ($serverKey === '' || $signatureKey === '') {
            return false;
        }

        $expected = hash('sha512', $orderId . $statusCode . $grossAmount . $serverKey);

        return hash_equals($expected, $signatureKey);
    }

    /**
     * Actively query Midtrans /v2/{order_id}/status so payments are confirmed immediately
     * after Snap onSuccess even before the webhook arrives.
     */
    public static function fetchTransactionStatus(string $orderId): ?array
    {
        if (! self::isConfigured()) {
            return null;
        }

        try {
            $response = Http::timeout(10)
                ->withBasicAuth(self::serverKey(), '')
                ->acceptJson()
                ->get(self::apiBaseUrl() . '/v2/' . urlencode($orderId) . '/status');

            if ($response->successful() && is_array($response->json())) {
                return $response->json();
            }
        } catch (\Throwable $e) {
            Log::warning('Midtrans status check failed: ' . $e->getMessage(), ['order_id' => $orderId]);
        }

        return null;
    }

    /**
     * Apply a Midtrans status payload (from webhook or status API) to a Transaction.
     *
     * @return string Resulting local status ('paid' | 'rejected' | 'pending')
     */
    public static function handleStatusPayload(Transaction $transaction, array $payload): string
    {
        $txStatus = strtolower((string) ($payload['transaction_status'] ?? ''));
        $fraudStatus = strtolower((string) ($payload['fraud_status'] ?? ''));
        $paymentType = (string) ($payload['payment_type'] ?? 'Midtrans');

        $isSettled = $txStatus === 'settlement'
            || ($txStatus === 'capture' && ($fraudStatus === '' || $fraudStatus === 'accept'));

        if ($isSettled) {
            if ($transaction->status !== 'paid') {
                $transaction->update([
                    'payment_method' => 'Midtrans (' . strtoupper(str_replace('_', ' ', $paymentType)) . ')',
                ]);
                TransactionApprovalService::approve(
                    $transaction,
                    null,
                    "Pembayaran terverifikasi otomatis oleh Midtrans ({$paymentType})."
                );
            }

            return 'paid';
        }

        if (in_array($txStatus, ['deny', 'cancel', 'expire', 'failure'], true)) {
            if ($transaction->status === 'pending') {
                TransactionApprovalService::reject(
                    $transaction,
                    null,
                    "Transaksi Midtrans berstatus {$txStatus}."
                );
            }

            return 'rejected';
        }

        return $transaction->status;
    }
}
