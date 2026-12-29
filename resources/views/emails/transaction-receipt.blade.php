<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Struk Pembayaran #{{ $orderId }} — JAVAFood Explorer</title>
</head>
<body style="margin:0; padding:0; background-color:#f6f6f7; font-family:-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; color:#111827; -webkit-font-smoothing:antialiased;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#f6f6f7; padding:36px 14px;">
        <tr>
            <td align="center">
                <!-- Main Minimalist Card -->
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:560px; background-color:#ffffff; border-radius:16px; overflow:hidden; border:1px solid #e6e7eb;">
                    <!-- Thin Signature Accent Line -->
                    <tr>
                        <td style="height:4px; background-color:#c8431b; font-size:0; line-height:0;">&nbsp;</td>
                    </tr>

                    <!-- Top Bar: Brand + Status Pill -->
                    <tr>
                        <td style="padding:28px 34px 20px 34px;">
                            <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
                                <tr>
                                    <td valign="middle">
                                        <table role="presentation" cellspacing="0" cellpadding="0" border="0">
                                            <tr>
                                                <td valign="middle" style="padding-right:10px;">
                                                    <img
                                                        src="{{ $logoUrl }}"
                                                        alt="JAVAFood"
                                                        width="34"
                                                        height="34"
                                                        style="display:block; width:34px; height:34px; border-radius:8px; border:1px solid #eeeeee; object-fit:contain; background-color:#ffffff;"
                                                    >
                                                </td>
                                                <td valign="middle">
                                                    <div style="font-size:16px; font-weight:800; letter-spacing:-0.3px; color:#111827; line-height:1.1;">
                                                        JAVA<span style="color:#c8431b;">Food</span>
                                                    </div>
                                                    <div style="font-size:11px; color:#6b7280; margin-top:2px;">
                                                        Explorer
                                                    </div>
                                                </td>
                                            </tr>
                                        </table>
                                    </td>
                                    <td align="right" valign="middle">
                                        <span style="display:inline-block; padding:5px 12px; border-radius:999px; background-color:#ecfdf5; border:1px solid #d1fae5; color:#047857; font-size:12px; font-weight:700;">
                                            &#9679;&nbsp; Lunas
                                        </span>
                                        @if ($isResend)
                                            <span style="display:inline-block; margin-left:4px; padding:5px 10px; border-radius:999px; background-color:#f3f4f6; color:#4b5563; font-size:11px; font-weight:600;">
                                                Salinan
                                            </span>
                                        @endif
                                    </td>
                                </tr>
                            </table>
                        </td>
                    </tr>

                    <!-- Hero Amount Section (Scannable in 2 Seconds) -->
                    <tr>
                        <td style="padding:4px 34px 26px 34px;">
                            <div style="font-size:12px; font-weight:600; color:#6b7280; letter-spacing:0.3px; text-transform:uppercase;">
                                Struk Pembayaran &middot; #{{ $orderId }}
                            </div>
                            <div style="font-size:36px; font-weight:800; color:#111827; letter-spacing:-0.03em; line-height:1.15; margin-top:8px;">
                                {{ $amountFormatted }}
                            </div>
                            <div style="font-size:13px; color:#6b7280; margin-top:6px; line-height:1.5;">
                                Dibayar pada {{ $paidAtFormatted }} &middot; {{ $paymentMethod }}
                            </div>
                        </td>
                    </tr>

                    <!-- Hairline Divider -->
                    <tr>
                        <td style="padding:0 34px;">
                            <div style="height:1px; background-color:#efefef; font-size:0; line-height:0;">&nbsp;</div>
                        </td>
                    </tr>

                    <!-- Concise Greeting -->
                    <tr>
                        <td style="padding:22px 34px 10px 34px;">
                            <p style="margin:0; font-size:14px; line-height:1.6; color:#374151;">
                                Halo <strong style="color:#111827;">{{ $customerName }}</strong>, pembayaran Anda telah kami terima. Layanan <strong style="color:#111827;">{{ $itemLabel }}</strong>@if ($spotName) untuk <strong style="color:#111827;">{{ $spotName }}</strong>@endif kini aktif di akun Anda.
                            </p>
                        </td>
                    </tr>

                    <!-- Clean Itemized Summary Box -->
                    <tr>
                        <td style="padding:14px 34px 20px 34px;">
                            <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#fafafa; border:1px solid #eeeeee; border-radius:12px;">
                                <tr>
                                    <td style="padding:16px 18px 12px 18px;">
                                        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
                                            <tr>
                                                <td valign="top" style="padding-right:12px;">
                                                    <div style="font-size:14px; font-weight:700; color:#111827;">
                                                        {{ $itemLabel }}
                                                    </div>
                                                    <div style="font-size:12px; color:#6b7280; margin-top:3px;">
                                                        {{ $serviceCategory }}@if ($spotName) &middot; {{ $spotName }}@endif
                                                    </div>
                                                </td>
                                                <td align="right" valign="top" style="font-size:14px; font-weight:600; color:#111827; white-space:nowrap;">
                                                    {{ $amountFormatted }}
                                                </td>
                                            </tr>
                                        </table>
                                    </td>
                                </tr>
                                <tr>
                                    <td style="padding:0 18px;">
                                        <div style="height:1px; background-color:#eaeaea; font-size:0; line-height:0;">&nbsp;</div>
                                    </td>
                                </tr>
                                <tr>
                                    <td style="padding:12px 18px 16px 18px;">
                                        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
                                            <tr>
                                                <td style="font-size:13px; font-weight:700; color:#374151;">
                                                    Total Dibayar
                                                </td>
                                                <td align="right" style="font-size:16px; font-weight:800; color:#111827; white-space:nowrap;">
                                                    {{ $amountFormatted }}
                                                </td>
                                            </tr>
                                        </table>
                                    </td>
                                </tr>
                            </table>
                        </td>
                    </tr>

                    <!-- Metadata Key-Value Rows -->
                    <tr>
                        <td style="padding:0 34px 24px 34px;">
                            <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="font-size:13px; line-height:1.5;">
                                <tr>
                                    <td style="padding:7px 0; color:#6b7280; border-bottom:1px solid #f3f4f6;">Nomor Struk</td>
                                    <td style="padding:7px 0; text-align:right; font-family:'SFMono-Regular', Consolas, monospace; font-weight:600; color:#111827; border-bottom:1px solid #f3f4f6;">{{ $orderId }}</td>
                                </tr>
                                <tr>
                                    <td style="padding:7px 0; color:#6b7280; border-bottom:1px solid #f3f4f6;">Akun Pembeli</td>
                                    <td style="padding:7px 0; text-align:right; font-weight:500; color:#111827; border-bottom:1px solid #f3f4f6;">{{ $customerEmail }}</td>
                                </tr>
                                @if ($isMembership && $expiresAtFormatted)
                                    <tr>
                                        <td style="padding:7px 0; color:#6b7280; border-bottom:1px solid #f3f4f6;">Masa Aktif Hingga</td>
                                        <td style="padding:7px 0; text-align:right; font-weight:700; color:#047857; border-bottom:1px solid #f3f4f6;">{{ $expiresAtFormatted }}</td>
                                    </tr>
                                @endif
                                <tr>
                                    <td style="padding:7px 0; color:#6b7280; border-bottom:1px solid #f3f4f6;">Metode Pembayaran</td>
                                    <td style="padding:7px 0; text-align:right; font-weight:500; color:#111827; border-bottom:1px solid #f3f4f6;">{{ $paymentMethod }}</td>
                                </tr>
                                <tr>
                                    <td style="padding:7px 0; color:#6b7280;">Status Verifikasi</td>
                                    <td style="padding:7px 0; text-align:right; font-weight:500; color:#111827;">{{ $verifierLabel }}</td>
                                </tr>
                            </table>
                        </td>
                    </tr>

                    <!-- Single Clean CTA -->
                    <tr>
                        <td style="padding:4px 34px 32px 34px;">
                            <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
                                <tr>
                                    <td align="center">
                                        <a href="{{ $actionUrl }}" style="display:inline-block; padding:12px 26px; background-color:#c8431b; color:#ffffff; text-decoration:none; font-size:14px; font-weight:700; border-radius:10px;">
                                            {{ $actionLabel }} &rarr;
                                        </a>
                                    </td>
                                </tr>
                                <tr>
                                    <td align="center" style="padding-top:12px;">
                                        <a href="{{ $notificationsUrl }}" style="font-size:12px; font-weight:600; color:#6b7280; text-decoration:underline;">
                                            Lihat Riwayat Transaksi di Akun Anda
                                        </a>
                                    </td>
                                </tr>
                            </table>
                        </td>
                    </tr>

                    <!-- Minimalist Footer -->
                    <tr>
                        <td style="background-color:#fafafa; border-top:1px solid #efefef; padding:18px 34px; text-align:center;">
                            <p style="margin:0 0 6px 0; font-size:12px; color:#6b7280; line-height:1.5;">
                                Simpan email ini sebagai bukti transaksi elektronik resmi dari <strong>JAVAFood Explorer</strong>.
                            </p>
                            <p style="margin:0; font-size:11px; color:#9ca3af;">
                                <a href="https://javafood.my.id" style="color:#6b7280; text-decoration:none;">javafood.my.id</a>
                                &nbsp;&middot;&nbsp;
                                Butuh bantuan? Gunakan Live Chat CS di halaman Profil Anda.
                            </p>
                        </td>
                    </tr>
                </table>
            </td>
        </tr>
    </table>
</body>
</html>
