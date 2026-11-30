<?php

namespace App\Notifications;

use App\Models\Transaction;
use Illuminate\Bus\Queueable;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

class PaymentConfirmationNotification extends Notification
{
    use Queueable;

    public function __construct(
        public Transaction $transaction
    ) {}

    /**
     * Get the notification's delivery channels.
     */
    public function via(object $notifiable): array
    {
        return ['mail', 'database'];
    }

    /**
     * Get the mail representation of the notification.
     */
    public function toMail(object $notifiable): MailMessage
    {
        $isMembership = $this->transaction->type === 'membership';
        $targetLabel = $isMembership
            ? ($this->transaction->package_name ?? 'Membership JAVAFood')
            : ($this->transaction->culinarySpot->name ?? 'Toko Anda');

        return (new MailMessage)
            ->subject('Pembayaran Disetujui Admin — JAVAFood Explorer')
            ->greeting('Halo, ' . $notifiable->name . '!')
            ->line('Pembayaran untuk **' . $targetLabel . '** telah diverifikasi dan disetujui oleh Admin JAVAFood.')
            ->line('Detail Transaksi:')
            ->line('- Order ID: ' . $this->transaction->order_id)
            ->line('- Jumlah: Rp ' . number_format((float) $this->transaction->amount, 0, ',', '.'))
            ->line('- Metode: ' . ($this->transaction->payment_method ?? 'Transfer Manual'))
            ->line('- Status: **DISETUJUI / LUNAS**')
            ->line('- Waktu Konfirmasi: ' . ($this->transaction->paid_at?->format('d M Y H:i') ?? now()->format('d M Y H:i')))
            ->action(
                $isMembership ? 'Buka Ruang Membership' : 'Lihat Dashboard Merchant',
                url($isMembership ? '/membership' : '/merchant/dashboard')
            )
            ->line('Terima kasih telah menggunakan JAVAFood Explorer!');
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

        return [
            'category' => 'receipt',
            'title' => "Pembayaran Disetujui Admin — {$label}",
            'message' => "Transaksi {$this->transaction->order_id} sebesar Rp " . number_format((float) $this->transaction->amount, 0, ',', '.') . " telah disetujui oleh Admin JAVAFood dan layanan Anda kini aktif.",
            'transaction_id' => $this->transaction->id,
            'invoice_id' => $this->transaction->order_id,
            'order_id' => $this->transaction->order_id,
            'plan_name' => $label,
            'amount' => 'Rp ' . number_format((float) $this->transaction->amount, 0, ',', '.'),
            'payment_method' => $this->transaction->payment_method ?? 'Verifikasi Admin',
            'expires_at' => $this->transaction->paid_at?->format('d M Y') ?? now()->format('d M Y'),
            'spot_name' => $spotName ?? '',
            'action_url' => $isMembership ? '/merchant/membership' : '/merchant/promotion',
        ];
    }
}
