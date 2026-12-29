<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Struk Pembayaran #{{ $orderId }} — JAVAFood Explorer</title>
</head>
<body style="margin:0; padding:0; background-color:#f6f1eb; font-family:-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color:#1f1916; -webkit-font-smoothing:antialiased;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#f6f1eb; padding:32px 14px;">
        <tr>
            <td align="center">
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:580px; background-color:#ffffff; border-radius:20px; overflow:hidden; border:1px solid #e7ddd3; box-shadow:0 8px 24px rgba(31,25,22,0.06);">
                    <!-- Header Brand -->
                    <tr>
                        <td style="background:linear-gradient(135deg, #c8431b 0%, #e05a2b 100%); padding:28px 32px; text-align:center;">
                            <div style="font-size:22px; font-weight:800; letter-spacing:-0.3px; color:#ffffff;">
                                JAVAFood <span style="font-weight:400; opacity:0.92;">Explorer</span>
                            </div>
                            <div style="font-size:12px; color:#ffe7dc; margin-top:4px; letter-spacing:0.3px;">
                                Bukti Struk Transaksi Elektronik Resmi
                            </div>
                            @if ($isResend)
                                <div style="display:inline-block; margin-top:10px; padding:4px 12px; border-radius:999px; background-color:rgba(255,255,255,0.2); color:#ffffff; font-size:11px; font-weight:700;">
                                    SALINAN STRUK
                                </div>
                            @endif
                        </td>
                    </tr>

                    <!-- Status Badge & Greeting -->
                    <tr>
                        <td style="padding:28px 32px 16px 32px;">
                            <div style="text-align:center; margin-bottom:20px;">
                                <span style="display:inline-block; padding:6px 16px; border-radius:999px; background-color:#ecfdf5; border:1px solid #a7f3d0; color:#047857; font-size:12px; font-weight:800; letter-spacing:0.5px;">
                                    &#10003; PEMBAYARAN LUNAS &amp; TERVERIFIKASI
                                </span>
                            </div>

                            <p style="margin:0 0 8px 0; font-size:15px; font-weight:700; color:#1f1916;">
                                Halo, {{ $customerName }}!
                            </p>
                            <p style="margin:0; font-size:14px; line-height:1.6; color:#574c45;">
                                Terima kasih atas pembayaran Anda. Layanan <strong>{{ $itemLabel }}</strong>@if ($spotName) untuk <strong>{{ $spotName }}</strong>@endif telah aktif di akun JAVAFood Explorer Anda. Simpan email ini sebagai bukti transaksi resmi.
                            </p>
                        </td>
                    </tr>

                    <!-- Dashed Divider -->
                    <tr>
                        <td style="padding:4px 32px;">
                            <div style="border-top:2px dashed #e7ddd3;"></div>
                        </td>
                    </tr>

                    <!-- Receipt Details Table -->
                    <tr>
                        <td style="padding:18px 32px;">
                            <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="font-size:13px; line-height:1.5;">
                                <tr>
                                    <td style="padding:7px 0; color:#786a61;">Nomor Struk / Order ID</td>
                                    <td style="padding:7px 0; text-align:right; font-family:'SFMono-Regular', Consolas, monospace; font-weight:700; color:#1f1916;">{{ $orderId }}</td>
                                </tr>
                                <tr>
                                    <td style="padding:7px 0; color:#786a61;">Waktu Pembayaran</td>
                                    <td style="padding:7px 0; text-align:right; font-weight:600; color:#1f1916;">{{ $paidAtFormatted }}</td>
                                </tr>
                                <tr>
                                    <td style="padding:7px 0; color:#786a61;">Akun Pembeli</td>
                                    <td style="padding:7px 0; text-align:right; font-weight:600; color:#1f1916;">{{ $customerEmail }}</td>
                                </tr>
                                <tr>
                                    <td style="padding:7px 0; color:#786a61;">Kategori Layanan</td>
                                    <td style="padding:7px 0; text-align:right; font-weight:600; color:#1f1916;">{{ $serviceCategory }}</td>
                                </tr>
                                <tr>
                                    <td style="padding:7px 0; color:#786a61;">Paket / Item</td>
                                    <td style="padding:7px 0; text-align:right; font-weight:700; color:#c8431b;">{{ $itemLabel }}</td>
                                </tr>
                                @if ($spotName)
                                    <tr>
                                        <td style="padding:7px 0; color:#786a61;">Tempat Kuliner</td>
                                        <td style="padding:7px 0; text-align:right; font-weight:600; color:#1f1916;">{{ $spotName }}</td>
                                    </tr>
                                @endif
                                @if ($isMembership && $expiresAtFormatted)
                                    <tr>
                                        <td style="padding:7px 0; color:#786a61;">Masa Aktif Hingga</td>
                                        <td style="padding:7px 0; text-align:right; font-weight:700; color:#047857;">{{ $expiresAtFormatted }}</td>
                                    </tr>
                                @endif
                                <tr>
                                    <td style="padding:7px 0; color:#786a61;">Metode Pembayaran</td>
                                    <td style="padding:7px 0; text-align:right; font-weight:600; color:#1f1916;">{{ $paymentMethod }}</td>
                                </tr>
                                <tr>
                                    <td style="padding:7px 0; color:#786a61;">Status Verifikasi</td>
                                    <td style="padding:7px 0; text-align:right; font-weight:600; color:#1f1916;">{{ $verifierLabel }}</td>
                                </tr>
                            </table>
                        </td>
                    </tr>

                    <!-- Highlighted Total Box -->
                    <tr>
                        <td style="padding:4px 32px 24px 32px;">
                            <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#fcf8f4; border:1px solid #eedfd2; border-radius:14px;">
                                <tr>
                                    <td style="padding:16px 20px; font-size:13px; font-weight:700; color:#574c45;">
                                        TOTAL PEMBAYARAN
                                    </td>
                                    <td style="padding:16px 20px; text-align:right; font-size:20px; font-weight:800; color:#1f1916;">
                                        {{ $amountFormatted }}
                                    </td>
                                </tr>
                            </table>
                        </td>
                    </tr>

                    <!-- CTA Button -->
                    <tr>
                        <td align="center" style="padding:0 32px 28px 32px;">
                            <a href="{{ $actionUrl }}" style="display:inline-block; padding:13px 28px; background-color:#c8431b; color:#ffffff; text-decoration:none; font-size:14px; font-weight:700; border-radius:999px;">
                                {{ $actionLabel }}
                            </a>
                        </td>
                    </tr>

                    <!-- Footer -->
                    <tr>
                        <td style="background-color:#faf6f2; border-top:1px solid #efe7df; padding:18px 32px; text-align:center;">
                            <p style="margin:0 0 4px 0; font-size:12px; color:#786a61;">
                                Struk ini dibuat secara otomatis oleh sistem <strong>JAVAFood Explorer</strong>.
                            </p>
                            <p style="margin:0; font-size:11px; color:#9c8f86;">
                                Butuh bantuan terkait transaksi ini? Hubungi Live Chat CS di halaman Profil akun Anda.
                            </p>
                        </td>
                    </tr>
                </table>
            </td>
        </tr>
    </table>
</body>
</html>
