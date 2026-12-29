<?php

namespace App\Mail;

use App\Models\Transaction;
use App\Models\User;
use Carbon\CarbonInterface;
use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Address;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class TransactionReceiptMail extends Mailable
{
    use Queueable, SerializesModels;

    public string $orderId;
    public bool $isMembership;
    public string $customerName;
    public string $customerEmail;
    public string $serviceCategory;
    public string $itemLabel;
    public ?string $spotName;
    public string $amountFormatted;
    public string $paymentMethod;
    public string $verifierLabel;
    public string $paidAtFormatted;
    public ?string $expiresAtFormatted;
    public string $actionLabel;
    public string $actionUrl;
    public string $notificationsUrl;
    public string $logoUrl;
    public bool $isResend;

    public function __construct(
        public Transaction $transaction,
        ?User $approver = null,
        ?CarbonInterface $expiresAt = null,
        bool $isResend = false
    ) {
        $transaction->loadMissing(['user', 'culinarySpot', 'approvedBy']);

        $user = $transaction->user;
        $resolvedApprover = $approver ?? $transaction->approvedBy;
        $isMembership = $transaction->type === 'membership';

        $this->orderId = (string) $transaction->order_id;
        $this->isMembership = $isMembership;
        $this->customerName = (string) ($user?->name ?: 'Pelanggan JAVAFood');
        $this->customerEmail = (string) ($user?->email ?: '-');
        $this->serviceCategory = $isMembership ? 'Langganan Membership' : 'Promosi Tempat Kuliner';
        $this->spotName = $transaction->culinarySpot?->name;
        $this->itemLabel = $isMembership
            ? (string) ($transaction->package_name ?: 'Paket Membership JAVAFood')
            : (string) ($transaction->package_name ?: 'Promosi Toko');
        $this->amountFormatted = 'Rp ' . number_format((float) $transaction->amount, 0, ',', '.');
        $this->paymentMethod = (string) ($transaction->payment_method ?: 'Verifikasi Admin');
        $this->verifierLabel = $resolvedApprover
            ? 'Disetujui Admin JAVAFood'
            : 'Terverifikasi Otomatis via Midtrans';

        $paidAt = ($transaction->paid_at ?? now())->copy()->timezone('Asia/Jakarta');
        $this->paidAtFormatted = $paidAt->format('d M Y, H:i') . ' WIB';

        $resolvedExpires = $expiresAt ?? ($isMembership ? $user?->subscription_expires_at : null);
        $this->expiresAtFormatted = $resolvedExpires
            ? $resolvedExpires->copy()->timezone('Asia/Jakarta')->format('d M Y')
            : null;

        if ($isMembership) {
            $isMerchantAccount = ($user?->role ?? 'user') === 'merchant';
            $this->actionLabel = 'Buka Ruang Membership';
            $this->actionUrl = url($isMerchantAccount ? '/merchant/membership' : '/membership');
        } else {
            $this->actionLabel = 'Lihat Status Promosi Toko';
            $this->actionUrl = url('/merchant/promotion');
        }

        $this->notificationsUrl = url(($user?->role ?? 'user') === 'merchant' ? '/merchant/payments' : '/profile/notifications');

        $appUrl = rtrim((string) config('app.url', ''), '/');
        $publicAssetBase = (str_starts_with($appUrl, 'https://') && ! str_contains($appUrl, 'localhost'))
            ? $appUrl
            : 'https://javafood.my.id';
        $this->logoUrl = $publicAssetBase . '/images/javafood-logo.png';

        $this->isResend = $isResend;
    }

    public function envelope(): Envelope
    {
        $prefix = $this->isResend ? '[Salinan] ' : '';
        $replyToAddress = (string) config('mail.from.address');
        $replyToName = (string) config('mail.from.name', 'JAVAFood Explorer');

        return new Envelope(
            subject: "{$prefix}Struk Pembayaran #{$this->orderId} — JAVAFood Explorer",
            replyTo: filter_var($replyToAddress, FILTER_VALIDATE_EMAIL)
                ? [new Address($replyToAddress, $replyToName)]
                : [],
        );
    }

    public function content(): Content
    {
        return new Content(
            view: 'emails.transaction-receipt',
            text: 'emails.transaction-receipt-text',
        );
    }
}
