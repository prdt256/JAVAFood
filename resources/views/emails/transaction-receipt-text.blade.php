JAVAFood Explorer — Bukti Struk Transaksi Resmi
==================================================
@if ($isResend)
[SALINAN STRUK]
@endif

Halo, {{ $customerName }}!

Pembayaran Anda telah kami terima dan diverifikasi. Layanan {{ $itemLabel }}@if ($spotName) untuk {{ $spotName }}@endif kini sudah aktif di akun JAVAFood Explorer Anda.

Rincian Transaksi:
- Nomor Struk / Order ID : {{ $orderId }}
- Waktu Pembayaran       : {{ $paidAtFormatted }}
- Akun Pembeli           : {{ $customerEmail }}
- Kategori Layanan       : {{ $serviceCategory }}
- Paket / Item           : {{ $itemLabel }}
@if ($spotName)
- Tempat Kuliner         : {{ $spotName }}
@endif
@if ($isMembership && $expiresAtFormatted)
- Masa Aktif Hingga      : {{ $expiresAtFormatted }}
@endif
- Metode Pembayaran      : {{ $paymentMethod }}
- Status Verifikasi      : {{ $verifierLabel }}
- Total Pembayaran       : {{ $amountFormatted }}

Buka layanan Anda di:
{{ $actionUrl }}

Terima kasih telah menggunakan JAVAFood Explorer.
Butuh bantuan? Hubungi Live Chat CS di halaman Profil akun Anda.
