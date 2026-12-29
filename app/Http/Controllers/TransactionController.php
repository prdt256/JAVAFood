<?php

namespace App\Http\Controllers;

use App\Models\CulinarySpot;
use App\Models\Transaction;
use App\Support\ActivityLogger;
use App\Support\MidtransGatewayService;
use App\Support\PanelNotifier;
use App\Support\TransactionApprovalService;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class TransactionController extends Controller
{
    /**
     * Submit a new Spot Promotion payment request for Admin verification & approval.
     */
    public function store(Request $request)
    {
        if (! in_array($request->user()->role ?? 'user', ['merchant', 'admin'], true)) {
            abort(403, 'Promosi tempat kuliner hanya tersedia untuk Mitra Warung dan Admin.');
        }

        $validated = $request->validate([
            'spot_id' => ['required', 'exists:culinary_spots,id'],
            'package' => ['required', 'in:basic,premium,ultra'],
            'payment_method' => ['nullable', 'string', 'max:60'],
            'sender_note' => ['nullable', 'string', 'max:180'],
        ]);

        $packages = [
            'basic' => ['amount' => 50000, 'name' => 'Promosi Silver (7 Hari)'],
            'premium' => ['amount' => 150000, 'name' => 'Promosi Gold (15 Hari)'],
            'ultra' => ['amount' => 300000, 'name' => 'Promosi Platinum (30 Hari)'],
        ];

        $pkg = $packages[$validated['package']];
        $spot = CulinarySpot::findOrFail($validated['spot_id']);

        $user = $request->user();
        if (($user->role ?? 'user') !== 'admin' && (int) $spot->owner_id !== (int) $user->id) {
            abort(403, 'Anda hanya dapat mempromosikan toko milik Anda sendiri.');
        }

        if (in_array($spot->status, ['rejected', 'closed'], true)) {
            return redirect()->back()->withErrors([
                'spot_id' => 'Toko yang ditolak atau tutup tidak dapat diajukan untuk promosi.',
            ]);
        }

        $method = $validated['payment_method'] ?: 'QRIS Manual JAVAFood';
        $isMidtrans = $method === 'Midtrans Snap';

        if ($isMidtrans && ! MidtransGatewayService::isConfigured()) {
            $message = 'Midtrans belum dikonfigurasi di server. Silakan gunakan Jalur Darurat (Verifikasi Manual Admin).';
            if ($request->expectsJson()) {
                return response()->json(['success' => false, 'message' => $message], 422);
            }

            return redirect()->back()->withErrors(['payment_method' => $message]);
        }

        $transaction = Transaction::create([
            'user_id' => $request->user()->id,
            'spot_id' => $spot->id,
            'type' => 'spot_promotion',
            'package_key' => $validated['package'],
            'package_name' => $pkg['name'],
            'order_id' => 'JF-PRM-' . strtoupper(Str::random(8)),
            'status' => 'pending',
            'amount' => $pkg['amount'],
            'payment_method' => $method,
            'sender_note' => $validated['sender_note'] ?? null,
        ]);

        if ($isMidtrans) {
            $snapToken = MidtransGatewayService::createSnapToken(
                $transaction,
                $user,
                "{$pkg['name']} - {$spot->name}",
                url('/merchant/payments')
            );

            if (! $snapToken) {
                $transaction->delete();

                return response()->json([
                    'success' => false,
                    'message' => 'Gagal menghubungi Midtrans Snap. Silakan coba lagi atau gunakan Jalur Darurat (Manual Admin).',
                ], 502);
            }

            ActivityLogger::record(
                $user,
                'transaction',
                'promotion.snap_created',
                "Memulai pembayaran Midtrans {$pkg['name']} untuk {$spot->name}",
                "Order ID {$transaction->order_id} · Rp " . number_format($pkg['amount'], 0, ',', '.') . '.',
                $user->id,
                'Transaction',
                $transaction->id
            );

            return response()->json([
                'success' => true,
                'snap_token' => $snapToken,
                'client_key' => MidtransGatewayService::clientKey(),
                'snap_js_url' => MidtransGatewayService::snapJsUrl(),
                'order_id' => $transaction->order_id,
            ]);
        }

        TransactionApprovalService::insertNotification($request->user()->id, [
            'category' => 'payment_pending',
            'title' => "Menunggu Persetujuan Admin — {$pkg['name']}",
            'message' => "Pengajuan promosi untuk '{$spot->name}' ({$transaction->order_id}) sedang diverifikasi oleh Admin JAVAFood.",
            'invoice_id' => $transaction->order_id,
            'plan_name' => "{$pkg['name']} — {$spot->name}",
            'amount' => 'Rp ' . number_format($pkg['amount'], 0, ',', '.'),
            'payment_method' => $method,
            'expires_at' => 'Menunggu Verifikasi Admin',
        ]);

        ActivityLogger::record(
            $request->user(),
            'transaction',
            'promotion.requested',
            "Mengajukan {$pkg['name']} untuk {$spot->name}",
            "Order ID {$transaction->order_id} · Rp " . number_format($pkg['amount'], 0, ',', '.') . " ({$method}). Menunggu verifikasi Admin.",
            $request->user()->id,
            'Transaction',
            $transaction->id
        );

        PanelNotifier::notifyAdmins([
            'category' => 'payment_pending',
            'title' => "Pembayaran Promosi Masuk — {$spot->name}",
            'message' => "{$request->user()->name} mengajukan {$pkg['name']} (Rp " . number_format($pkg['amount'], 0, ',', '.') . ", {$transaction->order_id}).",
            'action_url' => '/admin/dashboard?tab=transactions',
        ], $request->user()->id);

        return redirect()->route('merchant.payments')->with([
            'success' => "Pengajuan {$pkg['name']} untuk {$spot->name} berhasil dikirim (Order ID: {$transaction->order_id}). Menunggu persetujuan Admin.",
            'pending_order_id' => $transaction->order_id,
        ]);
    }

    /**
     * Actively verify a Midtrans transaction status from the authenticated user's checkout flow.
     */
    public function verifyMidtransStatus(Request $request, string $orderId)
    {
        $transaction = Transaction::where('order_id', $orderId)->firstOrFail();
        $user = $request->user();

        if (($user->role ?? 'user') !== 'admin' && (int) $transaction->user_id !== (int) $user->id) {
            abort(403, 'Anda tidak memiliki akses ke transaksi ini.');
        }

        if ($transaction->status === 'paid') {
            return response()->json(['success' => true, 'status' => 'paid']);
        }

        $payload = MidtransGatewayService::fetchTransactionStatus($orderId);
        if (! $payload) {
            return response()->json(['success' => false, 'status' => $transaction->status], 200);
        }

        $newStatus = MidtransGatewayService::handleStatusPayload($transaction, $payload);

        return response()->json([
            'success' => true,
            'status' => $newStatus,
        ]);
    }

    /**
     * Midtrans Payment Notification Webhook (SHA-512 signature verified).
     */
    public function webhookMidtrans(Request $request)
    {
        $orderId = (string) $request->input('order_id', '');
        $statusCode = (string) $request->input('status_code', '');
        $grossAmount = (string) $request->input('gross_amount', '');
        $signatureKey = (string) $request->input('signature_key', '');

        if ($orderId === '' || $statusCode === '' || $grossAmount === '' || $signatureKey === '') {
            return response()->json(['message' => 'Payload webhook tidak lengkap.'], 400);
        }

        if (! MidtransGatewayService::verifySignature($orderId, $statusCode, $grossAmount, $signatureKey)) {
            return response()->json(['message' => 'Signature Midtrans tidak valid.'], 403);
        }

        $transaction = Transaction::where('order_id', $orderId)->first();
        if (! $transaction) {
            return response()->json(['message' => 'Transaksi tidak ditemukan.'], 404);
        }

        $resultStatus = MidtransGatewayService::handleStatusPayload($transaction, $request->all());

        return response()->json([
            'message' => 'Webhook Midtrans diproses.',
            'order_id' => $orderId,
            'status' => $resultStatus,
        ], 200);
    }

    /**
     * Resend an official receipt email for a paid transaction (owner or admin only).
     */
    public function resendReceipt(Request $request, string $orderId)
    {
        $transaction = Transaction::with(['user', 'culinarySpot', 'approvedBy'])
            ->where('order_id', $orderId)
            ->firstOrFail();

        $actor = $request->user();
        if (($actor->role ?? 'user') !== 'admin' && (int) $transaction->user_id !== (int) $actor->id) {
            abort(403, 'Anda tidak memiliki akses ke transaksi ini.');
        }

        if ($transaction->status !== 'paid') {
            $message = 'Hanya transaksi berstatus lunas yang dapat dikirimkan struknya.';
            if ($request->expectsJson()) {
                return response()->json(['success' => false, 'message' => $message], 422);
            }

            return redirect()->back()->with('error', $message);
        }

        $sent = TransactionApprovalService::sendReceiptEmail(
            $transaction,
            $transaction->approvedBy,
            null,
            true
        );

        if (! $sent) {
            $message = 'Gagal mengirim email struk saat ini. Silakan periksa konfigurasi mail server atau coba lagi nanti.';
            if ($request->expectsJson()) {
                return response()->json(['success' => false, 'message' => $message], 502);
            }

            return redirect()->back()->with('error', $message);
        }

        $recipient = $transaction->user?->email ?? 'email akun Anda';
        $message = "Salinan struk #{$transaction->order_id} berhasil dikirim ulang ke {$recipient}.";

        if ($request->expectsJson()) {
            return response()->json(['success' => true, 'message' => $message]);
        }

        return redirect()->back()->with('success', $message);
    }
}
