<?php

namespace App\Notifications;

use App\Models\Transaction;
use App\Models\User;
use Illuminate\Bus\Queueable;
use Illuminate\Notifications\Notification;

class PaymentConfirmationNotification extends Notification
{
    use Queueable;

    public function __construct(
        public Transaction $transaction,
        public ?User $approver = null
    ) {}

    /**
     * In-app database receipt only; email receipt is delivered via TransactionReceiptMail
     * so both Membership and Spot Promotion share one resilient receipt email template.
     */
    public function via(object $notifiable): array
    {
        return ['database'];
    }

    /**
     * Get the array representation of the notification (stored in DB).
     */
    public function toArray(object $notifiable): array
    {
        $isMembership = $this->transaction->type === 'membership';
        $spotName = $this->transaction->culinarySpot->name ?? null;
        $label = $isMembership
            ? ($this->transaction->package_name ?? 'Paket Membership')
            : (($this->transaction->package_name ?? 'Promosi Toko') . ($spotName ? " — {$spotName}" : ''));

        $isAdminApproved = $this->approver !== null || $this->transaction->approved_by !== null;
        $titlePrefix = $isAdminApproved ? 'Pembayaran Disetujui Admin' : 'Pembayaran Terverifikasi Midtrans';
        $verifierPhrase = $isAdminApproved ? 'disetujui oleh Admin JAVAFood' : 'terverifikasi otomatis oleh Midtrans';

        return [
            'category' => 'receipt',
            'title' => "{$titlePrefix} — {$label}",
            'message' => "Transaksi {$this->transaction->order_id} sebesar Rp " . number_format((float) $this->transaction->amount, 0, ',', '.') . " telah {$verifierPhrase} dan layanan Anda kini aktif.",
            'transaction_id' => $this->transaction->id,
            'invoice_id' => $this->transaction->order_id,
            'order_id' => $this->transaction->order_id,
            'plan_name' => $label,
            'amount' => 'Rp ' . number_format((float) $this->transaction->amount, 0, ',', '.'),
            'payment_method' => $this->transaction->payment_method ?? ($isAdminApproved ? 'Verifikasi Admin' : 'Midtrans'),
            'expires_at' => $this->transaction->paid_at?->format('d M Y') ?? now()->format('d M Y'),
            'spot_name' => $spotName ?? '',
            'action_url' => $isMembership ? '/merchant/membership' : '/merchant/promotion',
        ];
    }
}
