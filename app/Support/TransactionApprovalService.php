<?php

namespace App\Support;

use App\Mail\TransactionReceiptMail;
use App\Models\CulinarySpot;
use App\Models\SupportMessage;
use App\Models\Transaction;
use App\Models\User;
use App\Notifications\PaymentConfirmationNotification;
use Carbon\CarbonInterface;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Str;

class TransactionApprovalService
{
    /**
     * Approve a pending transaction (`spot_promotion` or `membership`),
     * activate the purchased entitlement, issue an official receipt notification,
     * and optionally dispatch a Telegram alert.
     */
    public static function approve(Transaction $transaction, ?User $admin = null, ?string $adminNote = null): void
    {
        if ($transaction->status === 'paid') {
            return;
        }

        $transaction->loadMissing(['user', 'culinarySpot']);
        $membershipExpiresAt = null;

        DB::transaction(function () use ($transaction, $admin, $adminNote, &$membershipExpiresAt) {
            $transaction->update([
                'status' => 'paid',
                'paid_at' => now(),
                'rejected_at' => null,
                'approved_by' => $admin?->id,
                'admin_note' => $adminNote,
            ]);

            if ($transaction->type === 'membership') {
                $membershipExpiresAt = self::activateMembership($transaction, $admin);
            } else {
                self::activateSpotPromotion($transaction, $admin);
            }
        });

        self::sendReceiptEmail($transaction, $admin, $membershipExpiresAt);
        self::sendTelegramAlert($transaction, $admin);
    }

    /**
     * Send official transaction receipt email via configured mail transport (Resend / SMTP).
     * Never throws so payment activation & webhooks remain resilient during mail outages.
     */
    public static function sendReceiptEmail(
        Transaction $transaction,
        ?User $admin = null,
        ?CarbonInterface $expiresAt = null,
        bool $isResend = false
    ): bool {
        $transaction->loadMissing(['user', 'culinarySpot', 'approvedBy']);
        $recipient = trim((string) ($transaction->user?->email ?? ''));

        if ($recipient === '' || ! filter_var($recipient, FILTER_VALIDATE_EMAIL)) {
            return false;
        }

        try {
            Mail::to($recipient)->send(new TransactionReceiptMail(
                $transaction,
                $admin,
                $expiresAt,
                $isResend
            ));

            return true;
        } catch (\Throwable $e) {
            Log::error('Gagal mengirim email struk transaksi: ' . $e->getMessage(), [
                'order_id' => $transaction->order_id,
                'recipient' => $recipient,
                'mailer' => config('mail.default'),
            ]);

            return false;
        }
    }

    /**
     * Reject a pending transaction and notify the requester with the reason.
     */
    public static function reject(Transaction $transaction, ?User $admin = null, ?string $reason = null): void
    {
        if ($transaction->status === 'paid') {
            return;
        }

        $transaction->loadMissing(['user', 'culinarySpot']);
        $finalReason = trim((string) $reason) !== ''
            ? trim((string) $reason)
            : 'Pembayaran belum terverifikasi oleh Admin. Silakan cek bukti transfer atau hubungi Support Team.';

        $transaction->update([
            'status' => 'rejected',
            'rejected_at' => now(),
            'approved_by' => $admin?->id,
            'admin_note' => $finalReason,
        ]);

        if ($transaction->user) {
            $itemLabel = $transaction->type === 'membership'
                ? ($transaction->package_name ?? 'Paket Membership')
                : (($transaction->package_name ?? 'Promosi Toko') . ($transaction->culinarySpot ? " ({$transaction->culinarySpot->name})" : ''));

            self::insertNotification($transaction->user->id, [
                'category' => 'payment_rejected',
                'title' => "Pengajuan Pembayaran Ditolak — {$transaction->order_id}",
                'message' => "Pengajuan {$itemLabel} belum dapat disetujui Admin. Catatan: {$finalReason}",
                'invoice_id' => $transaction->order_id,
                'plan_name' => $itemLabel,
                'amount' => 'Rp ' . number_format((float) $transaction->amount, 0, ',', '.'),
                'payment_method' => $transaction->payment_method ?? '-',
                'expires_at' => '-',
            ]);
        }
    }

    /**
     * Insert a standardized database notification row for a user.
     */
    public static function insertNotification(int $userId, array $payload): void
    {
        DB::table('notifications')->insert([
            'id' => (string) Str::uuid(),
            'type' => 'App\\Notifications\\MembershipNotification',
            'notifiable_type' => 'App\\Models\\User',
            'notifiable_id' => $userId,
            'data' => json_encode($payload),
            'read_at' => null,
            'created_at' => now(),
            'updated_at' => now(),
        ]);
    }

    private static function activateSpotPromotion(Transaction $transaction, ?User $admin = null): void
    {
        if ($transaction->spot_id) {
            $spot = CulinarySpot::find($transaction->spot_id);
            if ($spot) {
                // Model ->update() fires CulinarySpot::saved so CatalogCache flushes automatically
                $spot->update(['is_promoted' => true]);
            }
        }

        if ($transaction->user) {
            $transaction->user->notify(new PaymentConfirmationNotification($transaction, $admin));
        }
    }

    private static function activateMembership(Transaction $transaction, ?User $admin = null): ?CarbonInterface
    {
        $user = $transaction->user;
        if (! $user) {
            return null;
        }

        $defaultPlan = ($user->role ?? 'user') === 'merchant' ? 'ningrat_monthly' : 'food_monthly';
        $planKey = MembershipPlanCatalog::normalizePlanForRole(
            $transaction->package_key ?: $defaultPlan,
            $user->role ?? 'user'
        ) ?: $defaultPlan;

        $meta = MembershipPlanCatalog::meta($planKey);
        $months = max(1, (int) ($transaction->duration_months ?: $meta['months']));

        $canExtend = $transaction->is_extension
            && $user->subscription_tier === 'paid'
            && $user->subscription_plan === $planKey;

        $newStreak = $canExtend
            ? (($user->subscription_streak_months ?? 0) + $months)
            : $months;

        $expiresAt = now()->addMonths($newStreak);

        $user->update([
            'subscription_tier' => 'paid',
            'subscription_plan' => $planKey,
            'subscription_expires_at' => $expiresAt,
            'subscription_streak_months' => $newStreak,
        ]);

        $planLabel = $transaction->package_name ?: 'Membership JAVAFood';
        $planDisplay = str_starts_with(strtolower($planLabel), 'paket ') ? $planLabel : "Paket {$planLabel}";
        $amountLabel = 'Rp ' . number_format((float) $transaction->amount, 0, ',', '.');
        $methodLabel = $transaction->payment_method ?: 'Verifikasi Admin';
        $verifierLabel = $admin ? "disetujui Admin JAVAFood" : "terverifikasi otomatis oleh Midtrans";

        self::insertNotification($user->id, [
            'category' => 'receipt',
            'title' => "Tanda Terima Membership — {$planLabel}",
            'message' => "Pembayaran {$amountLabel} ({$methodLabel}) telah {$verifierLabel}. {$planDisplay} aktif selama {$newStreak} bulan hingga " . $expiresAt->format('d M Y') . '.',
            'invoice_id' => $transaction->order_id,
            'plan_name' => $planLabel,
            'amount' => $amountLabel,
            'payment_method' => $methodLabel,
            'expires_at' => $expiresAt->format('d M Y'),
        ]);

        SupportMessage::create([
            'user_id' => $user->id,
            'sender_type' => 'cs',
            'topic' => $admin ? 'Balasan Kurator / Admin' : 'Konfirmasi Pembayaran Otomatis',
            'message' => "Halo Kak {$user->name}! Pembayaran {$planDisplay} Anda (Order ID: {$transaction->order_id}) telah {$verifierLabel}. Seluruh benefit Membership sudah aktif hingga " . $expiresAt->format('d M Y') . '.',
        ]);

        return $expiresAt;
    }

    private static function sendTelegramAlert(Transaction $transaction, ?User $admin): void
    {
        $botToken = config('services.telegram.bot_token');
        $chatId = config('services.telegram.chat_id');

        if (! $botToken || ! $chatId) {
            return;
        }

        $isMembership = $transaction->type === 'membership';
        $targetText = $isMembership
            ? "👑 <b>Paket:</b> " . ($transaction->package_name ?? 'Membership')
            : "🏪 <b>Kuliner:</b> " . ($transaction->culinarySpot->name ?? 'Unknown Spot');

        $amountFormatted = number_format((float) $transaction->amount, 0, ',', '.');
        $approverName = $admin?->name ?? 'Admin';

        $message = "✅ <b>Pembayaran Disetujui Admin!</b>\n\n"
            . "🏷️ <b>Order ID:</b> <code>{$transaction->order_id}</code>\n"
            . "{$targetText}\n"
            . "💰 <b>Jumlah:</b> Rp {$amountFormatted}\n"
            . "👤 <b>User:</b> " . ($transaction->user->name ?? 'Unknown') . "\n"
            . "🛡️ <b>Disetujui Oleh:</b> {$approverName}\n"
            . "📅 <b>Tanggal:</b> " . now()->format('Y-m-d H:i:s') . " WIB";

        try {
            Http::post("https://api.telegram.org/bot{$botToken}/sendMessage", [
                'chat_id' => $chatId,
                'text' => $message,
                'parse_mode' => 'HTML',
            ]);
        } catch (\Exception $e) {
            Log::error('Failed to send Telegram notification: ' . $e->getMessage());
        }
    }
}
