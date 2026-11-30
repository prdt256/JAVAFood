import React, { useState } from 'react';
import { Head, Link, usePage } from '@inertiajs/react';
import AppLayout from '@/Layouts/AppLayout';
import MembershipCheckoutModal, { normalizePlanForRole, PlanKey } from '@/Components/MembershipCheckoutModal';

export default function Profile() {
    const { auth, flash } = usePage<any>().props;
    const [checkoutModalOpen, setCheckoutModalOpen] = useState(false);
    const [selectedPlanForCheckout, setSelectedPlanForCheckout] = useState<PlanKey>('ningrat_monthly');

    if (!auth?.user) {
        return (
            <>
                <Head title="Profile" />
                <div className="flex-1 flex flex-col w-full max-w-4xl mx-auto px-6 py-6 pb-20">
                    <div className="flex items-center justify-between mb-4">
                        <Link
                            href="/"
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-ink-300 hover:border-primary text-ink-700 hover:text-primary font-bold text-xs bg-surface shadow-sm transition-all hover:scale-105 active:scale-95"
                        >
                            <span className="material-symbols-outlined text-[18px]">arrow_back</span>
                            <span>Kembali</span>
                        </Link>
                        <Link
                            href="/"
                            className="w-9 h-9 rounded-full border border-ink-300 flex items-center justify-center hover:bg-ink-100 text-ink-500 hover:text-ink-900 transition-colors shadow-sm"
                            aria-label="Tutup"
                            title="Tutup & ke Beranda"
                        >
                            <span className="material-symbols-outlined text-[18px]">close</span>
                        </Link>
                    </div>

                    <div className="flex-1 flex flex-col items-center justify-center py-12">
                        <div
                            className="w-28 h-28 rounded-3xl flex items-center justify-center mb-8"
                            style={{
                                background: 'linear-gradient(135deg, color-mix(in srgb, var(--color-primary) 12%, transparent) 0%, color-mix(in srgb, var(--color-primary-300) 8%, transparent) 100%)',
                            }}
                        >
                            <span
                                className="material-symbols-outlined fill-icon"
                                style={{ fontSize: '56px', color: 'var(--color-primary)' }}
                            >
                                account_circle
                            </span>
                        </div>
                        <h2 className="font-display text-2xl font-semibold text-ink-900 mb-2 text-center" style={{ letterSpacing: '-0.02em' }}>
                            Profil Kamu
                        </h2>
                        <p className="text-ink-500 text-center max-w-sm mb-8 leading-relaxed">
                            Login untuk melihat dan mengelola profil kamu, termasuk paket Free Tier / Membership dan preferensi kuliner.
                        </p>
                        <Link
                            href="/login"
                            className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl font-bold text-sm text-white transition-all duration-300 hover:shadow-xl active:scale-95"
                            style={{
                                background: 'linear-gradient(135deg, var(--color-primary-500) 0%, var(--color-primary-300) 100%)',
                                boxShadow: '0 4px 20px color-mix(in srgb, var(--color-primary) 30%, transparent)',
                            }}
                        >
                            <span className="material-symbols-outlined" style={{ fontSize: '20px' }}>login</span>
                            Login Sekarang
                        </Link>
                    </div>
                </div>
            </>
        );
    }

    const user = auth.user;
    const isAdmin = user.role === 'admin';
    const isMerchant = user.role === 'merchant';
    const isPaid = user.subscription_tier === 'paid';
    const currentPlan: PlanKey = isPaid
        ? normalizePlanForRole(user.subscription_plan || (isMerchant ? 'juragan_quarterly' : 'food_quarterly'), user.role)
        : 'free';
    const unreadNotifications = auth?.unread_notifications_count || 0;

    const currentPlanName = isPaid
        ? (
              {
                  food_monthly: 'Pencicip (1 Bulan)',
                  food_quarterly: 'Pelancong (3 Bulan)',
                  food_yearly: 'Penjelajah Sejati (12 Bulan)',
                  ningrat_monthly: 'Ningrat (1 Bulan)',
                  juragan_quarterly: 'Juragan (3 Bulan)',
                  sultan_yearly: 'Sultan (12 Bulan)',
              } as Record<string, string>
          )[currentPlan] || 'Member Aktif'
        : isAdmin
          ? 'Akses Penuh Admin (Semua Tier Terbuka)'
          : 'Paket Gratis';

    const handleSelectPlan = (plan: PlanKey) => {
        setSelectedPlanForCheckout(normalizePlanForRole(plan, user.role));
        setCheckoutModalOpen(true);
    };

    const menuItems = [
        { icon: 'edit', label: 'Edit Profil', desc: 'Ubah nama, email, dan foto profil', href: '/profile/edit', badge: 0 },
        { icon: 'lock', label: 'Keamanan', desc: 'Ubah password akun', href: '/profile/security', badge: 0 },
        { icon: 'notifications', label: 'Notifikasi & Tanda Terima', desc: 'Tanda terima membership dan info status akun', href: '/profile/notifications', badge: unreadNotifications },
    ];

    const stats = [
        { icon: 'favorite', label: 'Favorit', value: String(auth?.favorite_spots?.length || 0) },
        { icon: 'card_giftcard', label: 'Buah Tangan', value: String(user.buah_tangan_claims?.length || 0) },
        { icon: 'workspace_premium', label: 'Status', value: isPaid ? 'Member' : 'Gratis' },
    ];

    return (
        <>
            <Head title="Profile" />

            <div className="flex-1 flex flex-col">
                {/* Profile Header */}
                <div className="relative overflow-hidden">
                    <div
                        className="absolute inset-0"
                        style={{
                            background: 'linear-gradient(160deg, var(--color-primary-600) 0%, var(--color-primary-500) 40%, var(--color-primary-300) 100%)',
                        }}
                    />
                    <div
                        className="absolute -top-20 -right-20 w-64 h-64 rounded-full opacity-10"
                        style={{ background: 'radial-gradient(circle, #fff 0%, transparent 70%)' }}
                    />

                    <div className="relative px-6 pt-6 pb-10">
                        <div className="max-w-2xl mx-auto flex items-center justify-between mb-4">
                            <Link
                                href="/"
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/20 hover:bg-white/30 text-white font-bold text-xs backdrop-blur-md transition-all hover:scale-105 active:scale-95"
                            >
                                <span className="material-symbols-outlined text-[18px]">arrow_back</span>
                                <span>Kembali</span>
                            </Link>
                            <Link
                                href="/"
                                className="w-8 h-8 rounded-full bg-white/20 hover:bg-white/30 text-white flex items-center justify-center backdrop-blur-md transition-all hover:scale-105 active:scale-95"
                                aria-label="Tutup"
                                title="Tutup & ke Beranda"
                            >
                                <span className="material-symbols-outlined text-[18px]">close</span>
                            </Link>
                        </div>

                        <div className="max-w-2xl mx-auto flex flex-col items-center text-center">
                            <div className="relative mb-5">
                                {user.avatar_url ? (
                                    <img
                                        src={user.avatar_url}
                                        alt={user.name}
                                        className="w-24 h-24 rounded-full object-cover"
                                        style={{
                                            border: '3px solid rgba(255,255,255,0.9)',
                                            boxShadow: '0 8px 32px rgba(0,0,0,0.18)',
                                        }}
                                    />
                                ) : (
                                    <div
                                        className="w-24 h-24 rounded-full flex items-center justify-center text-white font-bold text-3xl"
                                        style={{
                                            background: 'rgba(255,255,255,0.2)',
                                            border: '3px solid rgba(255,255,255,0.9)',
                                            boxShadow: '0 8px 32px rgba(0,0,0,0.18)',
                                            backdropFilter: 'blur(8px)',
                                        }}
                                    >
                                        {user.name.charAt(0).toUpperCase()}
                                    </div>
                                )}
                            </div>

                            <h2 className="text-xl font-bold text-white mb-1" style={{ letterSpacing: '-0.01em' }}>
                                {user.name}
                            </h2>
                            <p className="text-white/75 text-sm mb-3">{user.email}</p>
                            <div className="flex flex-wrap items-center justify-center gap-2">
                                <span
                                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold"
                                    style={{
                                        background: 'rgba(255,255,255,0.2)',
                                        color: '#fff',
                                        backdropFilter: 'blur(4px)',
                                    }}
                                >
                                    <span className="material-symbols-outlined" style={{ fontSize: '13px' }}>
                                        {user.role === 'admin' ? 'admin_panel_settings' : user.role === 'merchant' ? 'storefront' : 'person'}
                                    </span>
                                    {user.role === 'admin' ? 'Admin' : user.role === 'merchant' ? 'Merchant' : 'Pengguna'}
                                </span>
                                <span
                                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-extrabold"
                                    style={{
                                        background: isPaid ? '#fbbf24' : 'rgba(255,255,255,0.25)',
                                        color: isPaid ? '#451a03' : '#fff',
                                    }}
                                >
                                    <span className="material-symbols-outlined" style={{ fontSize: '14px' }}>
                                        {isPaid ? 'workspace_premium' : 'person_check'}
                                    </span>
                                    {isPaid ? `Member Aktif (${user.subscription_streak_months || 1} Bln)` : 'Akun Gratis'}
                                </span>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Content */}
                <div className="max-w-2xl w-full mx-auto px-6 py-6 space-y-5">
                    {flash?.success && (
                        <div className="p-3.5 rounded-2xl bg-green-50 border border-green-300 text-green-900 text-xs font-bold flex items-center gap-2">
                            <span className="material-symbols-outlined text-green-600 text-lg">check_circle</span>
                            <span>{flash.success}</span>
                        </div>
                    )}

                    {auth?.pending_membership && (
                        <div className="p-4 rounded-2xl bg-amber-50 border border-amber-300 text-amber-950 text-xs space-y-1">
                            <div className="flex items-center justify-between gap-2 flex-wrap">
                                <span className="inline-flex items-center gap-1.5 font-extrabold text-amber-900">
                                    <span className="material-symbols-outlined text-base">pending_actions</span>
                                    <span>Menunggu Persetujuan Admin</span>
                                </span>
                                <code className="font-mono font-bold text-[11px] px-2 py-0.5 rounded bg-white border border-amber-200">
                                    {auth.pending_membership.order_id}
                                </code>
                            </div>
                            <p className="text-amber-900/90 leading-relaxed">
                                Pengajuan <strong>{auth.pending_membership.package_name}</strong> (Rp{' '}
                                {Number(auth.pending_membership.amount).toLocaleString('id-ID')} via{' '}
                                {auth.pending_membership.payment_method}) sedang ditinjau Admin JAVAFood. Paket otomatis aktif segera setelah disetujui.
                            </p>
                        </div>
                    )}

                    {/* Quick Stats */}
                    <div className="grid grid-cols-3 gap-3">
                        {stats.map((stat) => (
                            <div
                                key={stat.label}
                                className="flex flex-col items-center py-4 px-2 rounded-2xl bg-surface border border-ink-300 shadow-sm"
                            >
                                <span className="material-symbols-outlined text-primary mb-1.5" style={{ fontSize: '22px' }}>{stat.icon}</span>
                                <span className="text-base font-bold text-ink-900">{stat.value}</span>
                                <span className="text-[11px] text-ink-400 font-medium tracking-wide uppercase">{stat.label}</span>
                            </div>
                        ))}
                    </div>

                    {/* Membership Card in Profile */}
                    <div className="rounded-3xl border-2 border-primary/25 bg-surface p-5 md:p-6 shadow-sm">
                        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                            <div className="flex items-center gap-2">
                                <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${isPaid ? 'bg-amber-100 text-amber-700' : 'bg-primary/10 text-primary'}`}>
                                    <span className="material-symbols-outlined">{isPaid ? 'workspace_premium' : 'card_membership'}</span>
                                </div>
                                <div>
                                    <span className="text-[10px] font-extrabold uppercase tracking-wider text-primary block">
                                        {isMerchant ? 'Langganan Mitra Warung' : isAdmin ? 'Akses Administrator' : 'Langganan Penikmat Kuliner'}
                                    </span>
                                    <h3 className="font-display font-bold text-base text-ink-900">
                                        {currentPlanName}
                                    </h3>
                                </div>
                            </div>
                            <span className={`px-3 py-1 rounded-full text-xs font-extrabold ${isPaid || isAdmin ? 'bg-amber-200 text-amber-950' : 'bg-ink-100 text-ink-700'}`}>
                                {isAdmin ? 'Admin Full Access' : isPaid ? 'Aktif' : 'Non-Member'}
                            </span>
                        </div>

                        <p className="text-xs text-ink-600 leading-relaxed mb-4">
                            {isAdmin
                                ? 'Sebagai Admin, Anda memiliki akses terbuka penuh 100% ke Ruang Member Penikmat Kuliner maupun Mitra Warung tanpa batas tier.'
                                : isMerchant
                                  ? isPaid
                                      ? 'Langganan mitra Anda aktif. Akses kalkulator SEO, riset kata kunci kota, template iklan, dan klaim buah tangan telah terbuka.'
                                      : 'Upgrade ke paket mitra untuk membuka panduan optimasi SEO toko, strategi iklan produk, layanan CS prioritas, dan buah tangan.'
                                  : isPaid
                                    ? 'Langganan Anda aktif! Nikmati voucher mitra, rute wisata kuliner Jawa, kalkulator tagihan & patungan, bandingkan warung, dan folder favorit.'
                                    : 'Mulai Rp 12.000/bulan untuk membuka voucher mitra, rute kuliner Jawa, kalkulator patungan warung, bandingkan warung, dan folder koleksi favorit.'}
                        </p>

                        {/* Role-Aware 4 Tier Quick Selector */}
                        {isMerchant ? (
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-4 text-xs">
                                <button
                                    type="button"
                                    onClick={() => handleSelectPlan('free')}
                                    className={`text-left p-3.5 rounded-2xl border-2 transition-all hover:shadow-md cursor-pointer ${
                                        currentPlan === 'free'
                                            ? 'border-ink-900 bg-ink-50/70'
                                            : 'border-ink-200 bg-background-light hover:border-primary/50'
                                    }`}
                                >
                                    <div className="flex items-center justify-between mb-1">
                                        <p className="font-bold text-ink-900">Gratis (Rp 0)</p>
                                        <span className={`text-[10px] font-extrabold px-2 py-0.5 rounded ${currentPlan === 'free' ? 'bg-ink-800 text-white' : 'bg-ink-100 text-ink-700'}`}>
                                            {currentPlan === 'free' ? 'Aktif' : 'Pilih Paket'}
                                        </span>
                                    </div>
                                    <ul className="space-y-1 text-ink-600 text-[11px]">
                                        <li>• Kelola toko &amp; balas ulasan</li>
                                        <li>• Chat CS (maks. 3 pesan/hari)</li>
                                        <li>• Tanpa panduan SEO &amp; iklan</li>
                                    </ul>
                                </button>

                                <button
                                    type="button"
                                    onClick={() => handleSelectPlan('ningrat_monthly')}
                                    className={`text-left p-3.5 rounded-2xl border-2 transition-all hover:shadow-md cursor-pointer ${
                                        currentPlan === 'ningrat_monthly'
                                            ? 'border-amber-500 bg-amber-50/70'
                                            : 'border-primary/30 bg-primary/5 hover:border-primary'
                                    }`}
                                >
                                    <div className="flex items-center justify-between mb-1">
                                        <p className="font-bold text-primary">Ningrat — Rp 29.000</p>
                                        <span className="text-[10px] font-extrabold px-2 py-0.5 rounded bg-amber-100 text-amber-900">
                                            {currentPlan === 'ningrat_monthly' ? 'Aktif • 1 Bln' : 'Pilih • 1 Bln'}
                                        </span>
                                    </div>
                                    <ul className="space-y-1 text-ink-700 text-[11px]">
                                        <li>• Panduan SEO toko &amp; template iklan</li>
                                        <li>• Chat CS 24/7 tanpa batas</li>
                                        <li>• Klaim buah tangan bulan ke-1</li>
                                    </ul>
                                </button>

                                <button
                                    type="button"
                                    onClick={() => handleSelectPlan('juragan_quarterly')}
                                    className={`text-left p-3.5 rounded-2xl border-2 transition-all hover:shadow-md cursor-pointer ${
                                        currentPlan === 'juragan_quarterly'
                                            ? 'border-amber-500 bg-amber-50/70'
                                            : 'border-ink-200 bg-background-light hover:border-primary'
                                    }`}
                                >
                                    <div className="flex items-center justify-between mb-1">
                                        <p className="font-bold text-ink-900">Juragan — Rp 69.000</p>
                                        <span className="text-[10px] font-extrabold px-2 py-0.5 rounded bg-primary text-white">
                                            {currentPlan === 'juragan_quarterly' ? 'Aktif • 3 Bln' : 'Pilih • 3 Bln'}
                                        </span>
                                    </div>
                                    <ul className="space-y-1 text-ink-600 text-[11px]">
                                        <li>• Riset kata kunci kota &amp; template iklan</li>
                                        <li>• Terbuka seluruh katalog buah tangan</li>
                                        <li>• Prioritas sorotan katalog mitra</li>
                                    </ul>
                                </button>

                                <button
                                    type="button"
                                    onClick={() => handleSelectPlan('sultan_yearly')}
                                    className={`text-left p-3.5 rounded-2xl border-2 transition-all hover:shadow-md cursor-pointer ${
                                        currentPlan === 'sultan_yearly'
                                            ? 'border-amber-500 bg-amber-50/70'
                                            : 'border-ink-200 bg-background-light hover:border-amber-500'
                                    }`}
                                >
                                    <div className="flex items-center justify-between mb-1">
                                        <p className="font-bold text-ink-900">Sultan — Rp 199.000</p>
                                        <span className="text-[10px] font-extrabold px-2 py-0.5 rounded bg-amber-200 text-amber-950">
                                            {currentPlan === 'sultan_yearly' ? 'Aktif • 12 Bln' : 'Pilih • 12 Bln'}
                                        </span>
                                    </div>
                                    <ul className="space-y-1 text-ink-600 text-[11px]">
                                        <li>• Semua fitur Juragan selama 1 tahun</li>
                                        <li>• Audit toko VIP oleh Tim Ahli</li>
                                        <li>• Diskon slot promosi toko 50%</li>
                                    </ul>
                                </button>
                            </div>
                        ) : (
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-4 text-xs">
                                <button
                                    type="button"
                                    onClick={() => handleSelectPlan('free')}
                                    className={`text-left p-3.5 rounded-2xl border-2 transition-all hover:shadow-md cursor-pointer ${
                                        currentPlan === 'free'
                                            ? 'border-ink-900 bg-ink-50/70'
                                            : 'border-ink-200 bg-background-light hover:border-primary/50'
                                    }`}
                                >
                                    <div className="flex items-center justify-between mb-1">
                                        <p className="font-bold text-ink-900">Gratis (Rp 0)</p>
                                        <span className={`text-[10px] font-extrabold px-2 py-0.5 rounded ${currentPlan === 'free' ? 'bg-ink-800 text-white' : 'bg-ink-100 text-ink-700'}`}>
                                            {currentPlan === 'free' ? 'Aktif' : 'Pilih Paket'}
                                        </span>
                                    </div>
                                    <ul className="space-y-1 text-ink-600 text-[11px]">
                                        <li>• Jelajah peta &amp; ulasan kuliner</li>
                                        <li>• Simpan favorit standar</li>
                                        <li>• Tanpa voucher &amp; kalkulator patungan</li>
                                    </ul>
                                </button>

                                <button
                                    type="button"
                                    onClick={() => handleSelectPlan('food_monthly')}
                                    className={`text-left p-3.5 rounded-2xl border-2 transition-all hover:shadow-md cursor-pointer ${
                                        currentPlan === 'food_monthly'
                                            ? 'border-amber-500 bg-amber-50/70'
                                            : 'border-primary/30 bg-primary/5 hover:border-primary'
                                    }`}
                                >
                                    <div className="flex items-center justify-between mb-1">
                                        <p className="font-bold text-primary">Pencicip — Rp 12.000</p>
                                        <span className="text-[10px] font-extrabold px-2 py-0.5 rounded bg-amber-100 text-amber-900">
                                            {currentPlan === 'food_monthly' ? 'Aktif • 1 Bln' : 'Pilih • 1 Bln'}
                                        </span>
                                    </div>
                                    <ul className="space-y-1 text-ink-700 text-[11px]">
                                        <li>• Voucher diskon warung (balik modal!)</li>
                                        <li>• Kalkulator patungan &amp; Compare warung</li>
                                        <li>• Rute kuliner &amp; folder favorit</li>
                                    </ul>
                                </button>

                                <button
                                    type="button"
                                    onClick={() => handleSelectPlan('food_quarterly')}
                                    className={`text-left p-3.5 rounded-2xl border-2 transition-all hover:shadow-md cursor-pointer ${
                                        currentPlan === 'food_quarterly'
                                            ? 'border-amber-500 bg-amber-50/70'
                                            : 'border-ink-200 bg-background-light hover:border-primary'
                                    }`}
                                >
                                    <div className="flex items-center justify-between mb-1">
                                        <p className="font-bold text-ink-900">Pelancong — Rp 29.000</p>
                                        <span className="text-[10px] font-extrabold px-2 py-0.5 rounded bg-primary text-white">
                                            {currentPlan === 'food_quarterly' ? 'Aktif • 3 Bln' : 'Pilih • 3 Bln'}
                                        </span>
                                    </div>
                                    <ul className="space-y-1 text-ink-600 text-[11px]">
                                        <li>• Semua fitur Pencicip 3 bulan penuh</li>
                                        <li>• Voucher rombongan &amp; oleh-oleh 20%</li>
                                        <li>• Folder wishlist &amp; lencana ulasan</li>
                                    </ul>
                                </button>

                                <button
                                    type="button"
                                    onClick={() => handleSelectPlan('food_yearly')}
                                    className={`text-left p-3.5 rounded-2xl border-2 transition-all hover:shadow-md cursor-pointer ${
                                        currentPlan === 'food_yearly'
                                            ? 'border-amber-500 bg-amber-50/70'
                                            : 'border-ink-200 bg-background-light hover:border-amber-500'
                                    }`}
                                >
                                    <div className="flex items-center justify-between mb-1">
                                        <p className="font-bold text-ink-900">Penjelajah Sejati — Rp 89.000</p>
                                        <span className="text-[10px] font-extrabold px-2 py-0.5 rounded bg-amber-200 text-amber-950">
                                            {currentPlan === 'food_yearly' ? 'Aktif • 12 Bln' : 'Pilih • 12 Bln'}
                                        </span>
                                    </div>
                                    <ul className="space-y-1 text-ink-600 text-[11px]">
                                        <li>• Semua fitur selama 12 bulan (~Rp 7,4rb/bln)</li>
                                        <li>• Voucher VIP 30% di mitra pilihan</li>
                                        <li>• Lencana Penjelajah Sejati di ulasan</li>
                                    </ul>
                                </button>
                            </div>
                        )}

                        {/* Action Buttons */}
                        <div className="flex flex-wrap gap-2">
                            <Link
                                href="/membership"
                                className="py-2.5 px-4 rounded-xl bg-primary hover:bg-primary/90 text-white font-bold text-xs transition-all flex items-center gap-1.5 shadow-sm"
                            >
                                <span className="material-symbols-outlined text-base">workspace_premium</span>
                                {isAdmin || isPaid ? 'Buka Ruang Member Sekarang' : 'Lihat Detail & Fitur Member'}
                            </Link>
                            {isPaid && (
                                <button
                                    type="button"
                                    onClick={() => handleSelectPlan('free')}
                                    className="py-2.5 px-3.5 rounded-xl border border-ink-300 hover:bg-ink-100 text-ink-600 font-bold text-xs transition-all cursor-pointer"
                                >
                                    Ubah ke Gratis
                                </button>
                            )}
                        </div>
                    </div>

                    {/* Menu Items */}
                    <div className="space-y-2">
                        {menuItems.map((item) => (
                            <Link
                                key={item.label}
                                href={item.href}
                                className="flex items-center gap-4 px-4 py-3.5 rounded-2xl bg-surface border border-ink-300 hover:border-primary/20 hover:shadow-sm transition-all duration-200 group"
                            >
                                <div
                                    className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 transition-colors group-hover:bg-primary/10"
                                    style={{ background: 'color-mix(in srgb, var(--color-primary) 7%, transparent)' }}
                                >
                                    <span className="material-symbols-outlined text-primary" style={{ fontSize: '20px' }}>{item.icon}</span>
                                </div>
                                <div className="flex-1 min-w-0">
                                    <div className="flex items-center gap-2">
                                        <p className="text-sm font-semibold text-ink-800">{item.label}</p>
                                        {item.badge > 0 && (
                                            <span className="px-2 py-0.5 rounded-full bg-red-500 text-white text-[10px] font-black">
                                                {item.badge} baru
                                            </span>
                                        )}
                                    </div>
                                    <p className="text-xs text-ink-400 truncate">{item.desc}</p>
                                </div>
                                <span className="material-symbols-outlined text-ink-300 group-hover:text-primary/60 transition-colors shrink-0" style={{ fontSize: '18px' }}>
                                    chevron_right
                                </span>
                            </Link>
                        ))}
                    </div>

                    {/* Admin / Merchant console link */}
                    {user.role === 'admin' && (
                        <div className="space-y-2.5">
                            <Link
                                href="/spot/submit"
                                className="flex items-center gap-4 px-4 py-3.5 rounded-2xl border border-secondary-300 bg-secondary-50/70 hover:bg-secondary-100/70 transition-all duration-200 group"
                            >
                                <div className="w-10 h-10 rounded-xl bg-secondary-600 text-white flex items-center justify-center shrink-0">
                                    <span className="material-symbols-outlined" style={{ fontSize: '20px' }}>add_location_alt</span>
                                </div>
                                <div className="flex-1 min-w-0">
                                    <p className="text-sm font-bold text-secondary-800">Tambah Tempat Kuliner</p>
                                    <p className="text-xs text-secondary-700">Tambahkan tempat makan baru langsung ke halaman utama</p>
                                </div>
                                <span className="material-symbols-outlined text-secondary-600 transition-colors shrink-0" style={{ fontSize: '18px' }}>
                                    chevron_right
                                </span>
                            </Link>
                            <Link
                                href="/admin/dashboard"
                                className="flex items-center gap-4 px-4 py-3.5 rounded-2xl border border-primary/15 bg-primary/[0.03] hover:bg-primary/[0.06] transition-all duration-200 group"
                            >
                                <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
                                    <span className="material-symbols-outlined text-primary" style={{ fontSize: '20px' }}>admin_panel_settings</span>
                                </div>
                                <div className="flex-1 min-w-0">
                                    <p className="text-sm font-semibold text-primary">Panel Admin</p>
                                    <p className="text-xs text-ink-400">Kelola data tempat kuliner dan moderasi ulasan</p>
                                </div>
                                <span className="material-symbols-outlined text-primary/30 group-hover:text-primary/60 transition-colors shrink-0" style={{ fontSize: '18px' }}>
                                    chevron_right
                                </span>
                            </Link>
                        </div>
                    )}
                    {user.role === 'merchant' && (
                        <Link
                            href="/merchant/dashboard"
                            className="flex items-center gap-4 px-4 py-3.5 rounded-2xl border border-primary/15 bg-primary/[0.03] hover:bg-primary/[0.06] transition-all duration-200 group"
                        >
                            <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
                                <span className="material-symbols-outlined text-primary" style={{ fontSize: '20px' }}>dashboard</span>
                            </div>
                            <div className="flex-1 min-w-0">
                                <p className="text-sm font-semibold text-primary">Dashboard Merchant</p>
                                <p className="text-xs text-ink-400">Kelola tempat kuliner kamu</p>
                            </div>
                            <span className="material-symbols-outlined text-primary/30 group-hover:text-primary/60 transition-colors shrink-0" style={{ fontSize: '18px' }}>
                                chevron_right
                            </span>
                        </Link>
                    )}

                    {/* Logout */}
                    <Link
                        href="/logout"
                        method="post"
                        as="button"
                        className="w-full flex items-center gap-4 px-4 py-3.5 rounded-2xl border border-red-100 hover:bg-red-50/60 transition-all duration-200 group mt-2"
                    >
                        <div className="w-10 h-10 rounded-xl bg-red-50 group-hover:bg-red-100 flex items-center justify-center transition-colors shrink-0">
                            <span className="material-symbols-outlined text-red-500" style={{ fontSize: '20px' }}>logout</span>
                        </div>
                        <p className="text-sm font-semibold text-red-600">Keluar dari Akun</p>
                    </Link>
                </div>
            </div>

            <MembershipCheckoutModal
                isOpen={checkoutModalOpen}
                onClose={() => setCheckoutModalOpen(false)}
                initialPlan={selectedPlanForCheckout}
                userRole={user.role}
                audienceRole={isMerchant ? 'merchant' : 'user'}
                currentTier={user.subscription_tier}
                currentStreakMonths={user.subscription_streak_months || 0}
            />
        </>
    );
}

Profile.layout = (page: React.ReactNode) => <AppLayout activeTab="profile" showFooter={false}>{page}</AppLayout>;
