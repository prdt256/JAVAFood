import React, { useEffect, useState } from 'react';
import { Link, usePage, usePoll } from '@inertiajs/react';
import PanelNotificationBell from '@/Components/PanelNotificationBell';
import {
    consumePaymentSuccessToast,
    PAYMENT_TOAST_EVENT,
    type PaymentSuccessToast,
} from '@/utils/midtrans';

interface MerchantLayoutProps {
    children: React.ReactNode;
    activeNav?: string;
    pollOnly?: string[];
}

const navItems = [
    { id: 'dashboard', icon: 'dashboard', label: 'Dashboard', href: '/merchant/dashboard' },
    { id: 'shops', icon: 'storefront', label: 'Toko Saya', href: '/merchant/shops' },
    { id: 'register', icon: 'add_business', label: 'Tambah Toko', href: '/merchant/shop/create' },
    { id: 'promotion', icon: 'campaign', label: 'Promosi', href: '/merchant/promotion' },
    { id: 'membership', icon: 'workspace_premium', label: 'Membership', href: '/merchant/membership' },
    { id: 'payments', icon: 'payments', label: 'Transaksi', href: '/merchant/payments' },
    { id: 'logs', icon: 'history', label: 'Log Aktivitas', href: '/merchant/logs' },
];

export default function MerchantLayout({ children, activeNav = 'dashboard', pollOnly = ['auth'] }: MerchantLayoutProps) {
    const { props, url } = usePage<any>();
    const { auth } = props;
    const [sidebarOpen, setSidebarOpen] = useState(false);
    const [paymentPopup, setPaymentPopup] = useState<PaymentSuccessToast | null>(null);
    const isPaid = auth?.user?.subscription_tier === 'paid';

    useEffect(() => {
        const queued = consumePaymentSuccessToast();
        if (queued) setPaymentPopup(queued);

        const onToast = (e: Event) => {
            const detail = (e as CustomEvent<PaymentSuccessToast>).detail;
            if (detail) setPaymentPopup(detail);
        };
        window.addEventListener(PAYMENT_TOAST_EVENT, onToast);
        return () => window.removeEventListener(PAYMENT_TOAST_EVENT, onToast);
    }, [url]);

    useEffect(() => {
        if (!paymentPopup) return;
        const timer = window.setTimeout(() => setPaymentPopup(null), 7000);
        return () => window.clearTimeout(timer);
    }, [paymentPopup]);

    // Live auto-sync every 10s (automatically pauses when tab is hidden)
    usePoll(10000, { only: pollOnly }, { keepAlive: false, autoStart: true });

    return (
        <div className="min-h-screen lg:h-screen lg:overflow-hidden flex flex-col bg-background-light">
            {/* Top Navbar */}
            <header className="sticky top-0 lg:static flex-shrink-0 z-50 bg-surface/85 backdrop-blur-xl border-b border-ink-300/80">
                <div className="flex items-center justify-between px-4 lg:px-8 h-16">
                    <div className="flex items-center gap-3">
                        <button
                            onClick={() => setSidebarOpen(!sidebarOpen)}
                            className="lg:hidden h-10 w-10 flex items-center justify-center rounded-xl hover:bg-ink-100 transition-colors"
                        >
                            <span className="material-symbols-outlined">{sidebarOpen ? 'close' : 'menu'}</span>
                        </button>
                        <Link href="/" className="flex items-center gap-3 group">
                            <img
                                src="/images/javafood-logo.png?v=3"
                                alt="JAVAFood Logo"
                                className="h-10 w-10 rounded-xl object-contain bg-white border border-primary/20 p-0.5 shadow-sm group-hover:scale-105 transition-transform"
                            />
                            <div className="hidden sm:block">
                                <h1 className="font-display text-lg font-bold tracking-tight text-ink-900 leading-tight">
                                    JAVA<span className="text-primary">Food</span>
                                </h1>
                                <p className="text-[10px] font-bold text-chip-ink tracking-widest uppercase leading-none">Merchant</p>
                            </div>
                        </Link>
                    </div>
                    <div className="flex items-center gap-3">
                        <Link
                            href="/merchant/membership"
                            className={`hidden md:inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl text-xs font-extrabold transition-all ${
                                isPaid
                                    ? 'bg-amber-200 text-amber-950 border border-amber-400'
                                    : 'bg-primary/10 text-primary hover:bg-primary/20'
                            }`}
                        >
                            <span className="material-symbols-outlined text-[16px]">workspace_premium</span>
                            {isPaid ? 'Member Aktif' : 'Upgrade Member'}
                        </Link>
                        <Link href="/" className="hidden sm:flex items-center gap-2 h-9 px-4 rounded-xl text-xs font-bold text-ink-600 bg-ink-100 hover:bg-ink-200 transition-colors">
                            <span className="material-symbols-outlined text-[16px]">arrow_back</span>
                            Kembali ke Situs
                        </Link>
                        <PanelNotificationBell theme="light" panelRole="merchant" />
                        <Link href="/profile" className="h-9 w-9 bg-chip rounded-xl flex items-center justify-center text-chip-ink font-display font-bold text-sm hover:ring-2 hover:ring-primary/30 transition-all" title="Profil & Langganan">
                            {auth?.user?.name?.charAt(0)?.toUpperCase() || 'M'}
                        </Link>
                    </div>
                </div>
            </header>

            <div className="flex flex-1 min-h-0">
                {/* Sidebar — Desktop (fixed; only main content scrolls) */}
                <aside className="hidden lg:flex flex-col w-[260px] flex-shrink-0 border-r border-ink-300/60 bg-surface h-full overflow-y-auto">
                    <div className="flex-1 py-6 px-4">
                        <p className="text-[10px] font-bold text-ink-400 uppercase tracking-widest px-3 mb-4">Menu Utama</p>
                        <nav className="flex flex-col gap-1">
                            {navItems.map((item) => {
                                const isActive = activeNav === item.id;
                                return (
                                    <Link
                                        key={item.id}
                                        href={item.href}
                                        className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold transition-all duration-200 ${
                                            isActive
                                                ? 'bg-primary text-white shadow-sm'
                                                : 'text-ink-500 hover:bg-ink-100 hover:text-ink-900'
                                        }`}
                                    >
                                        <span className={`material-symbols-outlined text-xl ${isActive ? 'fill-icon' : ''}`}>{item.icon}</span>
                                        {item.label}
                                    </Link>
                                );
                            })}
                        </nav>
                    </div>
                    <div className="p-4 border-t border-ink-300 space-y-3">
                        <div className="rounded-2xl p-4 text-white" style={{ background: 'linear-gradient(160deg, var(--color-primary-500), var(--color-primary-800))' }}>
                            <span className="material-symbols-outlined">workspace_premium</span>
                            <p className="font-display font-bold text-sm mt-1.5">
                                {isPaid ? 'Panduan SEO & Iklan' : 'Tingkatkan Visibilitas Toko'}
                            </p>
                            <p className="text-[11px] opacity-85 mt-1 mb-3 leading-relaxed">
                                {isPaid
                                    ? 'Akses modul optimasi SEO toko dan strategi promosi produk.'
                                    : 'Langganan mulai Rp 29rb/bulan untuk akses panduan SEO, iklan, dan buah tangan.'}
                            </p>
                            <Link href="/merchant/membership" className="block w-full text-center py-2 bg-amber-300 text-amber-950 text-xs font-extrabold rounded-lg hover:bg-amber-200 transition-colors mb-1.5">
                                {isPaid ? 'Buka Ruang Member' : 'Lihat Membership'}
                            </Link>
                            <Link href="/merchant/promotion" className="block w-full text-center py-2 bg-white/15 text-white text-xs font-bold rounded-lg hover:bg-white/25 transition-colors">
                                Promosi Toko
                            </Link>
                        </div>
                    </div>
                </aside>

                {/* Mobile Sidebar Overlay */}
                {sidebarOpen && (
                    <>
                        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-40 lg:hidden" onClick={() => setSidebarOpen(false)} />
                        <aside className="fixed top-16 left-0 bottom-0 w-[280px] bg-surface border-r border-ink-300 z-50 lg:hidden overflow-y-auto">
                            <div className="py-6 px-4">
                                <p className="text-[10px] font-bold text-ink-400 uppercase tracking-widest px-3 mb-4">Menu Utama</p>
                                <nav className="flex flex-col gap-1">
                                    {navItems.map((item) => {
                                        const isActive = activeNav === item.id;
                                        return (
                                            <Link
                                                key={item.id}
                                                href={item.href}
                                                onClick={() => setSidebarOpen(false)}
                                                className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold transition-all ${
                                                    isActive ? 'bg-primary text-white' : 'text-ink-600 hover:bg-ink-100'
                                                }`}
                                            >
                                                <span className={`material-symbols-outlined text-xl ${isActive ? 'fill-icon' : ''}`}>{item.icon}</span>
                                                {item.label}
                                            </Link>
                                        );
                                    })}
                                </nav>
                            </div>
                        </aside>
                    </>
                )}

                {/* Main Content — independent scroll container on desktop */}
                <main className="flex-1 min-w-0 lg:h-full lg:overflow-y-auto">{children}</main>
            </div>

            {paymentPopup && (
                <div className="fixed bottom-5 right-4 left-4 sm:left-auto sm:w-96 z-90 rounded-2xl bg-surface border-2 border-emerald-500 shadow-2xl p-4 flex items-start gap-3 animate-slideDown">
                    <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                        <span className="material-symbols-outlined text-xl">check_circle</span>
                    </div>
                    <div className="flex-1 min-w-0">
                        <p className="text-xs font-extrabold text-emerald-900">{paymentPopup.title}</p>
                        <p className="text-xs text-ink-700 mt-0.5 leading-relaxed">{paymentPopup.message}</p>
                        {paymentPopup.orderId && (
                            <p className="text-[10px] font-mono text-ink-500 mt-1">Order: {paymentPopup.orderId}</p>
                        )}
                    </div>
                    <button
                        type="button"
                        onClick={() => setPaymentPopup(null)}
                        className="text-ink-400 hover:text-ink-800 cursor-pointer shrink-0"
                        aria-label="Tutup pop-up"
                    >
                        <span className="material-symbols-outlined text-base">close</span>
                    </button>
                </div>
            )}
        </div>
    );
}
