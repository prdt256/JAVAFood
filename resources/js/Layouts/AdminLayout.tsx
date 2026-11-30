import React, { useState } from 'react';
import { Link, usePage, usePoll } from '@inertiajs/react';
import PanelNotificationBell from '@/Components/PanelNotificationBell';

interface AdminLayoutProps {
    children: React.ReactNode;
    title?: string;
    pollOnly?: string[];
}

const navItems = [
    { href: '/admin/dashboard', label: 'Ringkasan', icon: 'space_dashboard' },
    { href: '/admin/dashboard?tab=transactions', label: 'Verifikasi Pembayaran', icon: 'payments' },
    { href: '/spot/submit', label: 'Tambah Tempat', icon: 'add_location_alt' },
    { href: '/admin/dashboard?tab=pending', label: 'Menunggu', icon: 'pending_actions' },
    { href: '/admin/dashboard?tab=spots', label: 'Semua Tempat & Owner', icon: 'restaurant' },
    { href: '/admin/dashboard?tab=users', label: 'Kelola Role & User', icon: 'manage_accounts' },
    { href: '/admin/dashboard?tab=support', label: 'Kotak Masuk CS', icon: 'support_agent' },
    { href: '/admin/dashboard?tab=reviews', label: 'Moderasi Ulasan', icon: 'reviews' },
    { href: '/admin/dashboard?tab=categories-tags', label: 'Kategori & Tag', icon: 'sell' },
    { href: '/admin/dashboard?tab=closures', label: 'Laporan Penutupan', icon: 'report' },
    { href: '/admin/dashboard?tab=logs', label: 'Log Aktivitas', icon: 'history' },
];

function isNavItemActive(itemHref: string, currentUrl: string): boolean {
    if (currentUrl === itemHref) return true;
    if (itemHref.includes('tab=')) {
        return currentUrl.includes(itemHref.split('?')[1]);
    }
    if (itemHref === '/admin/dashboard') {
        return currentUrl.startsWith('/admin') && (!currentUrl.includes('tab=') || currentUrl.includes('tab=overview'));
    }
    return false;
}

export default function AdminLayout({ children, title = 'Dashboard', pollOnly = ['auth'] }: AdminLayoutProps) {
    const page = usePage<any>();
    const { auth } = page.props;
    const url = page.url;
    const [mobileNavOpen, setMobileNavOpen] = useState(false);

    // Live auto-sync every 10s (automatically pauses when tab is hidden)
    usePoll(10000, { only: pollOnly }, { keepAlive: false, autoStart: true });

    const renderNavLinks = (onSelect?: () => void) => (
        <nav style={{ marginTop: 24, display: 'flex', flexDirection: 'column', gap: 3 }}>
            {navItems.map((item) => {
                const isActive = isNavItemActive(item.href, url);
                return (
                    <Link
                        key={item.href}
                        href={item.href}
                        onClick={onSelect}
                        style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 12,
                            padding: '11px 12px',
                            borderRadius: 12,
                            fontSize: 13,
                            fontWeight: 600,
                            textDecoration: 'none',
                            color: isActive ? '#fff' : 'var(--color-admin-mut)',
                            background: isActive ? 'var(--color-admin-accent)' : 'transparent',
                            transition: 'all 0.2s',
                        }}
                    >
                        <span className="material-symbols-outlined" style={{ fontSize: 20 }}>{item.icon}</span>
                        {item.label}
                    </Link>
                );
            })}
            <div style={{ height: 1, background: 'var(--color-admin-line)', margin: '13px 6px' }} />
            <Link
                href="/"
                onClick={onSelect}
                style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 12,
                    padding: '11px 12px',
                    borderRadius: 12,
                    fontSize: 13,
                    fontWeight: 600,
                    textDecoration: 'none',
                    color: 'var(--color-admin-mut)',
                }}
            >
                <span className="material-symbols-outlined" style={{ fontSize: 20 }}>arrow_back</span>
                Kembali ke Situs
            </Link>
        </nav>
    );

    const renderBrandHeader = () => (
        <Link href="/" style={{ textDecoration: 'none', display: 'flex', alignItems: 'center', gap: 9, padding: '2px 6px' }}>
            <img
                src="/images/javafood-logo.png?v=3"
                alt="JAVAFood Logo"
                style={{ width: 34, height: 34, borderRadius: 8, objectFit: 'contain', background: '#fff', padding: 2 }}
            />
            <span style={{ fontFamily: 'var(--font-admin-display)', fontWeight: 800, fontSize: 19, letterSpacing: '-0.02em', color: 'var(--color-admin-ink)' }}>
                JAVAFood.
            </span>
            <span
                style={{
                    marginLeft: 'auto',
                    fontSize: 9,
                    fontWeight: 700,
                    textTransform: 'uppercase',
                    letterSpacing: '.06em',
                    background: 'var(--color-admin-chip)',
                    color: 'var(--color-admin-chip-ink)',
                    padding: '5px 7px',
                    borderRadius: 7,
                }}
            >
                Admin
            </span>
        </Link>
    );

    const renderAdminFooter = () => (
        <div
            style={{
                marginTop: 'auto',
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                padding: '14px 6px 0',
                borderTop: '1px solid var(--color-admin-line)',
            }}
        >
            <div
                style={{
                    width: 36,
                    height: 36,
                    borderRadius: 11,
                    background: 'var(--color-admin-chip)',
                    color: 'var(--color-admin-chip-ink)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontFamily: 'var(--font-admin-display)',
                    fontWeight: 700,
                    fontSize: 14,
                    flexShrink: 0,
                }}
            >
                {auth?.user?.name?.charAt(0)?.toUpperCase() || 'A'}
            </div>
            <div>
                <b style={{ display: 'block', fontSize: 13, fontWeight: 700 }}>{auth?.user?.name || 'Admin'}</b>
                <small style={{ fontSize: 11, color: 'var(--color-admin-mut)' }}>Administrator</small>
            </div>
        </div>
    );

    return (
        <div
            style={{
                background: 'var(--color-admin-bg)',
                color: 'var(--color-admin-ink)',
                fontFamily: 'var(--font-sans)',
            }}
            className="min-h-screen md:h-screen md:overflow-hidden flex flex-col md:flex-row"
        >
            {/* Sidebar — desktop only, fixed height; only main content scrolls */}
            <aside
                style={{
                    width: 252,
                    background: 'var(--color-admin-surface)',
                    borderRight: '1px solid var(--color-admin-line)',
                    padding: '22px 16px 18px',
                    flexDirection: 'column',
                }}
                className="hidden md:flex shrink-0 md:h-full md:overflow-y-auto"
            >
                {renderBrandHeader()}
                {renderNavLinks()}
                {renderAdminFooter()}
            </aside>

            {/* Mobile Drawer */}
            {mobileNavOpen && (
                <>
                    <div
                        className="fixed inset-0 bg-black/50 backdrop-blur-xs z-40 md:hidden"
                        onClick={() => setMobileNavOpen(false)}
                    />
                    <aside
                        style={{
                            width: 268,
                            background: 'var(--color-admin-surface)',
                            borderRight: '1px solid var(--color-admin-line)',
                            padding: '20px 16px 18px',
                        }}
                        className="fixed top-0 left-0 bottom-0 z-50 flex flex-col overflow-y-auto md:hidden"
                    >
                        {renderBrandHeader()}
                        {renderNavLinks(() => setMobileNavOpen(false))}
                        {renderAdminFooter()}
                    </aside>
                </>
            )}

            {/* Main Content — independent scroll container */}
            <main className="flex-1 min-w-0 md:h-full md:overflow-y-auto p-4 md:p-8">
                {/* Mobile-only compact header */}
                <div
                    className="flex md:hidden items-center justify-between mb-4 gap-3"
                    style={{ borderBottom: '1px solid var(--color-admin-line)', paddingBottom: 14 }}
                >
                    <div className="flex items-center gap-3 min-w-0">
                        <button
                            type="button"
                            onClick={() => setMobileNavOpen(true)}
                            style={{
                                width: 40,
                                height: 40,
                                borderRadius: 13,
                                background: 'var(--color-admin-surface)',
                                border: '1px solid var(--color-admin-line)',
                                color: 'var(--color-admin-ink)',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                flexShrink: 0,
                            }}
                            aria-label="Buka menu admin"
                        >
                            <span className="material-symbols-outlined" style={{ fontSize: 20 }}>menu</span>
                        </button>
                        <div className="min-w-0">
                            <small style={{ display: 'block', fontSize: 10.5, fontWeight: 600, color: 'var(--color-admin-mut)', textTransform: 'uppercase', letterSpacing: '.06em' }}>
                                Konsol Admin
                            </small>
                            <b className="truncate block" style={{ fontFamily: 'var(--font-admin-display)', fontSize: 19, fontWeight: 800 }}>{title}</b>
                        </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                        <PanelNotificationBell theme="dark" panelRole="admin" />
                        <Link
                            href="/logout"
                            method="post"
                            as="button"
                            style={{
                                width: 40,
                                height: 40,
                                borderRadius: 13,
                                background: 'var(--color-admin-surface)',
                                border: '1px solid var(--color-admin-line)',
                                color: 'var(--color-admin-ink)',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                flexShrink: 0,
                            }}
                            aria-label="Keluar"
                        >
                            <span className="material-symbols-outlined" style={{ fontSize: 20 }}>logout</span>
                        </Link>
                    </div>
                </div>

                {/* Desktop notification & live sync bar */}
                <div className="hidden md:flex items-center justify-end gap-3 mb-2">
                    <span
                        title="Data panel diperbarui otomatis setiap 10 detik saat tab aktif"
                        style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 6,
                            fontSize: 11,
                            fontWeight: 600,
                            color: 'var(--color-admin-mut)',
                            background: 'var(--color-admin-surface)',
                            border: '1px solid var(--color-admin-line)',
                            borderRadius: 999,
                            padding: '5px 11px',
                        }}
                    >
                        <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                        Live Sync
                    </span>
                    <PanelNotificationBell theme="dark" panelRole="admin" />
                </div>

                {children}
            </main>
        </div>
    );
}
