<!DOCTYPE html>
<html lang="{{ str_replace('_', '-', app()->getLocale()) }}">
<head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title inertia>{{ config('app.name', 'JAVAFood') }}</title>

    <!-- Material Symbols Outlined (non-blocking preload so FCP is instant on mobile) -->
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link
        rel="preload"
        as="style"
        href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@400..700,0..1&display=swap"
        onload="this.onload=null;this.rel='stylesheet'"
    />
    <noscript>
        <link href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@400..700,0..1&display=swap" rel="stylesheet" />
    </noscript>

    <!-- Favicon & PWA Setup -->
    <link rel="icon" type="image/png" sizes="32x32" href="/favicon-32x32.png?v=3">
    <link rel="shortcut icon" href="/favicon.ico?v=3">
    <link rel="manifest" href="/manifest.webmanifest">
    <meta name="theme-color" content="#2d5a27">
    <link rel="apple-touch-icon" href="/pwa-192x192.png?v=3">

    @viteReactRefresh
    @vite(['resources/css/app.css', 'resources/js/app.tsx'])
    @inertiaHead
</head>
<body class="bg-background-light text-ink-900 antialiased">
    @inertia
</body>
</html>
