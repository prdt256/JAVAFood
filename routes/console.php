<?php

use App\Mail\TransactionReceiptMail;
use App\Models\Transaction;
use App\Models\User;
use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Mail;

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote');

Artisan::command('javafood:test-mail {email : Alamat email tujuan untuk uji coba struk}', function (string $email) {
    $recipient = trim($email);
    if (! filter_var($recipient, FILTER_VALIDATE_EMAIL)) {
        $this->error("Alamat email tidak valid: {$recipient}");

        return self::FAILURE;
    }

    $mailer = (string) config('mail.default');
    $fromAddress = (string) config('mail.from.address');

    $this->info("Mengirim contoh struk transaksi ke {$recipient}...");
    $this->line("Mailer aktif : {$mailer}");
    $this->line("Pengirim     : {$fromAddress}");

    $sampleUser = new User([
        'name' => 'Tester JAVAFood',
        'email' => $recipient,
        'role' => 'user',
    ]);

    $sampleTx = new Transaction([
        'order_id' => 'JF-TEST-' . strtoupper(substr(md5((string) microtime(true)), 0, 6)),
        'type' => 'membership',
        'package_key' => 'food_monthly',
        'package_name' => 'Paket Penikmat Bulanan (Uji Coba)',
        'status' => 'paid',
        'amount' => 12000,
        'payment_method' => 'Midtrans (QRIS)',
        'paid_at' => now(),
    ]);
    $sampleTx->setRelation('user', $sampleUser);

    try {
        Mail::to($recipient)->send(new TransactionReceiptMail($sampleTx, null, now()->addMonth()));
        $this->info('Sukses! Email uji coba telah diproses oleh mailer "' . $mailer . '".');
        if ($mailer === 'log') {
            $this->warn('Catatan: MAIL_MAILER masih diset ke "log", jadi isi email dicatat di storage/logs/laravel.log dan belum dikirim ke inbox asli.');
        }

        return self::SUCCESS;
    } catch (\Throwable $e) {
        $this->error('Gagal mengirim email: ' . $e->getMessage());

        return self::FAILURE;
    }
})->purpose('Kirim email contoh struk transaksi JAVAFood untuk memverifikasi konfigurasi Resend/SMTP');
