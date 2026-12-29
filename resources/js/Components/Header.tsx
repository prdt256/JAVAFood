import React from 'react';
import { Link, router, usePage } from '@inertiajs/react';

interface HeaderProps {
    showSearch?: boolean;
    activeTab?: string;
}

const baseNavItems = [
    { id: 'home', icon: 'home', label: 'Beranda', href: '/' },
    { id: 'explore', icon: 'map', label: 'Jelajah Peta', href: '/jelajah' },
    { id: 'about', icon: 'auto_stories', label: 'Tentang', href: '/about' },
    { id: 'favorites', icon: 'favorite', label: 'Favorit', href: '/favorites' },
];

export default function Header({ showSearch = true, activeTab = 'home' }: HeaderProps) {
    const { url, props } = usePage<any>();
    const { auth } = props;
    const user = auth?.user;
    const isPaidMember = user?.subscription_tier === 'paid';

    const resolvedActiveTab = React.useMemo(() => {
        if (url.startsWith('/jelajah') || url.startsWith('/spot')) return 'explore';
        if (url.startsWith('/about')) return 'about';
        if (url.startsWith('/membership')) return 'membership';
        if (url.startsWith('/favorites')) return 'favorites';
        if (url.startsWith('/profile')) return 'profile';
        if (url === '/' || url.startsWith('/?')) return 'home';
        return activeTab;
    }, [url, activeTab]);

    const desktopNavItems =
        isPaidMember || resolvedActiveTab === 'membership'
            ? [
                  baseNavItems[0], // Beranda
                  baseNavItems[1], // Jelajah Peta
                  baseNavItems[2], // Tentang
                  { id: 'membership', icon: 'workspace_premium', label: 'Membership', href: '/membership' },
                  baseNavItems[3], // Favorit
              ]
            : baseNavItems;

    const [searchVal, setSearchVal] = React.useState(
        new URLSearchParams(typeof window !== 'undefined' ? window.location.search : '').get('search') || ''
    );
    const [mobileSearchOpen, setMobileSearchOpen] = React.useState(false);
    const [notifOpen, setNotifOpen] = React.useState(false);
    const notifRef = React.useRef<HTMLDivElement>(null);

    React.useEffect(() => {
        if (!notifOpen) return;

        const handleOutsideClick = (event: MouseEvent | TouchEvent) => {
            if (notifRef.current && !notifRef.current.contains(event.target as Node)) {
                setNotifOpen(false);
            }
        };

        const handleEscape = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                setNotifOpen(false);
            }
        };

        document.addEventListener('mousedown', handleOutsideClick);
        document.addEventListener('touchstart', handleOutsideClick, { passive: true });
        document.addEventListener('keydown', handleEscape);
        return () => {
            document.removeEventListener('mousedown', handleOutsideClick);
            document.removeEventListener('touchstart', handleOutsideClick);
            document.removeEventListener('keydown', handleEscape);
        };
    }, [notifOpen]);

    const notifications: any[] = auth?.notifications || [];
    const unreadCount: number = auth?.unread_notifications_count || 0;

    const handleMarkAllRead = () => {
        router.post('/notifications/read-all', {}, { preserveScroll: true });
    };

    const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            const q = searchVal.trim();
            router.get('/jelajah', q ? { search: q } : {}, { preserveState: true, preserveScroll: true });
        }
    };

    return (
        <header className="sticky top-0 z-50 border-b border-primary/10 bg-surface md:bg-surface/95 md:backdrop-blur-xs">
            <div className="flex items-center justify-between px-4 py-3 lg:px-12">
                {/* Brand */}
                <div className="flex items-center gap-3">
                    <Link href="/" prefetch className="flex items-center gap-2.5">
                        <img
                            src="/images/javafood-logo.png?v=3"
                            alt="JAVAFood Logo"
                            decoding="async"
                            className="h-10 w-10 rounded-xl object-contain bg-white border border-primary/20 p-0.5 shadow-sm"
                        />
                        <span className="font-display text-xl font-semibold tracking-tight text-ink-900">
                            JAVA<span className="text-primary">Food</span>
                        </span>
                    </Link>
                </div>

                {/* Desktop Navigation Links */}
                <nav className="hidden md:flex items-center gap-1.5 ml-6" aria-label="Navigasi utama">
                    {desktopNavItems.map((item) => {
                        const isActive = resolvedActiveTab === item.id;
                        return (
                            <Link
                                key={item.id}
                                href={item.href}
                                prefetch={item.id !== 'favorites'}
                                className={`relative flex items-center gap-2 px-4 py-2 rounded-xl text-sm transition-all duration-200 outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 ${
                                    isActive
                                        ? 'font-extrabold text-primary bg-primary/12 ring-1 ring-primary/25 shadow-2xs'
                                        : 'font-bold text-ink-700 hover:text-ink-900 hover:bg-ink-100/70'
                                }`}
                            >
                                <span
                                    className={`material-symbols-outlined ${isActive ? 'fill-icon' : ''}`}
                                    style={{ fontSize: '19px' }}
                                >
                                    {item.icon}
                                </span>
                                {item.label}
                                {isActive && (
                                    <span
                                        className="absolute bottom-0.5 left-1/2 -translate-x-1/2 w-7 h-1 rounded-full"
                                        style={{ background: 'linear-gradient(90deg, var(--color-primary-500), var(--color-primary-300))' }}
                                    />
                                )}
                            </Link>
                        );
                    })}
                </nav>

                {/* Optional Desktop Search Bar */}
                {showSearch && (
                    <div className="hidden lg:flex flex-1 justify-center px-6">
                        <div className="relative w-full max-w-sm group">
                            <div className="glass-search flex items-center w-full h-9 px-3.5 rounded-full transition-all duration-300 border border-ink-200">
                                <span className="material-symbols-outlined text-primary/60 group-focus-within:text-primary mr-2" style={{ fontSize: '18px' }}>
                                    search
                                </span>
                                <input
                                    className="w-full bg-transparent border-none focus:ring-0 text-xs placeholder:text-ink-400 font-medium outline-none"
                                    placeholder="Cari kuliner di peta... (Enter)"
                                    type="text"
                                    value={searchVal}
                                    onChange={(e) => setSearchVal(e.target.value)}
                                    onKeyDown={handleKeyDown}
                                />
                            </div>
                        </div>
                    </div>
                )}

                {/* Right Side: Distinct Role Console Pill + Notifications + Profile */}
                <div className="flex items-center gap-2">
                    {showSearch && (
                        <button
                            onClick={() => setMobileSearchOpen(!mobileSearchOpen)}
                            className="lg:hidden relative flex h-10 w-10 items-center justify-center rounded-full hover:bg-primary/10 transition-colors"
                            aria-label="Cari kuliner"
                        >
                            <span className="material-symbols-outlined text-ink-600">
                                {mobileSearchOpen ? 'close' : 'search'}
                            </span>
                        </button>
                    )}

                    {/* Prominent Role Workspace Pill (Admin vs Merchant) */}
                    {user?.role === 'admin' && (
                        <Link
                            href="/admin/dashboard"
                            className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-ink-900 hover:bg-primary text-amber-200 hover:text-white text-xs font-extrabold transition-colors shadow-xs"
                            title="Pusat Kendali Admin & Moderasi"
                        >
                            <span className="material-symbols-outlined text-[15px]">shield</span>
                            <span>Panel Admin</span>
                        </Link>
                    )}

                    {user?.role === 'merchant' && (
                        <Link
                            href="/merchant/dashboard"
                            className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-pastel-sage hover:bg-secondary hover:text-white text-pastel-sage-ink text-xs font-extrabold transition-colors shadow-2xs"
                            title="Kelola Warung, Menu & Ulasan Anda"
                        >
                            <span className="material-symbols-outlined text-[15px]">storefront</span>
                            <span>Studio Merchant</span>
                        </Link>
                    )}

                    {/* Notifications Bell */}
                    <div ref={notifRef} className="relative">
                        <button
                            type="button"
                            onClick={() => setNotifOpen((prev) => !prev)}
                            className="relative flex h-10 w-10 items-center justify-center rounded-full hover:bg-primary/10 transition-colors cursor-pointer"
                            title="Notifikasi & Balasan CS"
                            aria-expanded={notifOpen}
                            aria-haspopup="true"
                        >
                            <span className="material-symbols-outlined text-ink-600">notifications</span>
                            {unreadCount > 0 && (
                                <span className="absolute top-1.5 right-1.5 min-w-4.5 h-4.5 px-1 bg-red-500 text-white text-[10px] font-black rounded-full flex items-center justify-center border-2 border-surface">
                                    {unreadCount > 9 ? '9+' : unreadCount}
                                </span>
                            )}
                        </button>

                        {notifOpen && (
                            <div className="absolute right-0 top-full mt-2 w-80 sm:w-96 bg-surface border border-ink-300 rounded-2xl shadow-2xl overflow-hidden z-50">
                                    <div className="px-4 py-3 border-b border-ink-200 bg-ink-100/60 flex items-center justify-between">
                                        <div>
                                            <h3 className="text-xs font-extrabold uppercase tracking-wider text-ink-900">
                                                Notifikasi &amp; Balasan CS
                                            </h3>
                                            <p className="text-[11px] text-ink-500">
                                                {unreadCount > 0 ? `${unreadCount} pemberitahuan belum dibaca` : 'Status akun & tanda terima Anda'}
                                            </p>
                                        </div>
                                        {unreadCount > 0 && (
                                            <button
                                                type="button"
                                                onClick={handleMarkAllRead}
                                                className="text-[11px] font-bold text-primary hover:underline cursor-pointer"
                                            >
                                                Tandai Dibaca
                                            </button>
                                        )}
                                    </div>

                                    <div className="max-h-80 overflow-y-auto divide-y divide-ink-200">
                                        {!user ? (
                                            <div className="p-5 text-center space-y-2">
                                                <span className="material-symbols-outlined text-3xl text-ink-400">notifications_off</span>
                                                <p className="text-xs text-ink-600">Silakan login untuk melihat notifikasi dan balasan tim CS.</p>
                                                <Link
                                                    href="/login"
                                                    onClick={() => setNotifOpen(false)}
                                                    className="inline-block px-4 py-1.5 rounded-xl bg-primary text-white text-xs font-bold"
                                                >
                                                    Login
                                                </Link>
                                            </div>
                                        ) : notifications.length > 0 ? (
                                            notifications.map((notif: any) => {
                                                const d = notif.data || {};
                                                const isUnread = !notif.read_at;
                                                const isReceipt = d.category === 'receipt' || d.category === 'membership_receipt';
                                                const isSupport = d.category === 'support_reply';
                                                return (
                                                    <div
                                                        key={notif.id}
                                                        className={`p-3.5 text-xs transition-colors ${
                                                            isUnread ? 'bg-amber-50/60' : 'bg-surface hover:bg-ink-50/50'
                                                        }`}
                                                    >
                                                        <div className="flex items-start gap-2.5">
                                                            <div
                                                                className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${
                                                                    isReceipt
                                                                        ? 'bg-emerald-100 text-emerald-700'
                                                                        : isSupport
                                                                        ? 'bg-pastel-peach text-pastel-peach-ink'
                                                                        : 'bg-primary/10 text-primary'
                                                                }`}
                                                            >
                                                                <span className="material-symbols-outlined text-base">
                                                                    {isReceipt ? 'receipt_long' : isSupport ? 'support_agent' : 'notifications_active'}
                                                                </span>
                                                            </div>
                                                            <div className="flex-1 min-w-0">
                                                                <div className="flex items-center justify-between gap-2">
                                                                    <p className="font-bold text-ink-900 truncate">{d.title || 'Pemberitahuan'}</p>
                                                                    {isUnread && <span className="w-2 h-2 rounded-full bg-primary shrink-0" />}
                                                                </div>
                                                                <p className="text-ink-600 text-[11px] leading-relaxed mt-0.5">{d.message}</p>
                                                                {isSupport && (
                                                                    <Link
                                                                        href="/profile#cs"
                                                                        onClick={() => setNotifOpen(false)}
                                                                        className="inline-block mt-1.5 text-[11px] font-extrabold text-primary hover:underline"
                                                                    >
                                                                        Baca di Layanan CS Profil →
                                                                    </Link>
                                                                )}
                                                                <p className="text-[10px] text-ink-400 mt-1.5">{notif.created_at}</p>
                                                            </div>
                                                        </div>
                                                    </div>
                                                );
                                            })
                                        ) : (
                                            <div className="p-4 text-xs">
                                                <div className="p-3 rounded-xl bg-ink-50 border border-ink-200 flex items-start gap-2.5">
                                                    <span className="material-symbols-outlined text-primary text-lg">verified_user</span>
                                                    <div>
                                                        <p className="font-bold text-ink-900">
                                                            Status Akun: {isPaidMember ? 'Member Aktif' : 'Paket Gratis'}
                                                        </p>
                                                        <p className="text-[11px] text-ink-600 mt-0.5">
                                                            Balasan dari Tim CS/Admin, status toko, dan bukti klaim buah tangan akan tercatat di sini.
                                                        </p>
                                                    </div>
                                                </div>
                                            </div>
                                        )}
                                    </div>

                                    {user && (
                                        <div className="p-2.5 border-t border-ink-200 bg-ink-50/60">
                                            <Link
                                                href="/profile/notifications"
                                                onClick={() => setNotifOpen(false)}
                                                className="block w-full py-2 rounded-xl bg-primary/10 hover:bg-primary/20 text-primary text-xs font-extrabold text-center transition-colors"
                                            >
                                                Lihat Semua Riwayat Notifikasi
                                            </Link>
                                        </div>
                                    )}
                            </div>
                        )}
                    </div>

                    {/* User Avatar / Login */}
                    {user ? (
                        <div className="relative group cursor-pointer">
                            <Link
                                href="/profile"
                                className="h-10 w-10 rounded-full flex items-center justify-center overflow-hidden hover:ring-2 hover:ring-primary/30 transition-all"
                            >
                                {user.avatar_url ? (
                                    <img src={user.avatar_url} alt={user.name} className="w-full h-full object-cover" />
                                ) : (
                                    <div className="w-full h-full bg-primary/10 flex items-center justify-center text-primary font-bold">
                                        {user.name.charAt(0).toUpperCase()}
                                    </div>
                                )}
                            </Link>
                            <div className="absolute right-0 top-full pt-2 w-56 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all z-50">
                                <div className="bg-surface border border-ink-300 rounded-2xl shadow-lg overflow-hidden">
                                    <div className="p-3.5 border-b border-ink-200 bg-ink-100/50">
                                        <p className="text-sm font-bold text-ink-900 truncate">{user.name}</p>
                                        <p className="text-xs text-ink-500 truncate">{user.email}</p>
                                        <div className="flex items-center gap-1.5 mt-1.5 flex-wrap">
                                            <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase bg-ink-900 text-white">
                                                {user.role === 'admin' ? 'Admin' : user.role === 'merchant' ? 'Mitra Warung' : 'Penikmat'}
                                            </span>
                                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${isPaidMember ? 'bg-amber-200 text-amber-950' : 'bg-ink-200 text-ink-700'}`}>
                                                {isPaidMember ? 'Member VIP' : 'Gratis'}
                                            </span>
                                        </div>
                                    </div>
                                    <div className="p-2 space-y-0.5">
                                        <Link
                                            href="/profile"
                                            className={`block px-3 py-2 text-xs font-bold rounded-xl transition-colors ${
                                                resolvedActiveTab === 'profile'
                                                    ? 'bg-primary/10 text-primary'
                                                    : 'text-ink-700 hover:bg-ink-50 hover:text-primary'
                                            }`}
                                        >
                                            <span className="inline-flex items-center gap-2">
                                                <span className="material-symbols-outlined text-base">account_circle</span>
                                                Profil &amp; Akun
                                            </span>
                                        </Link>
                                        <Link
                                            href="/profile#cs"
                                            className="block px-3 py-2 text-xs font-bold text-ink-700 hover:bg-ink-50 hover:text-primary rounded-xl transition-colors"
                                        >
                                            <span className="inline-flex items-center gap-2">
                                                <span className="material-symbols-outlined text-base text-primary">support_agent</span>
                                                Layanan CS &amp; Bantuan
                                            </span>
                                        </Link>
                                        <Link
                                            href="/favorites"
                                            className="block px-3 py-2 text-xs font-bold text-ink-700 hover:bg-ink-50 hover:text-primary rounded-xl transition-colors"
                                        >
                                            <span className="inline-flex items-center gap-2">
                                                <span className="material-symbols-outlined text-base">favorite</span>
                                                Tempat Favorit
                                            </span>
                                        </Link>
                                        <Link
                                            href="/membership"
                                            className="block px-3 py-2 text-xs font-bold text-amber-800 hover:bg-amber-50 rounded-xl transition-colors"
                                        >
                                            <span className="inline-flex items-center gap-2">
                                                <span className="material-symbols-outlined text-base text-amber-600">workspace_premium</span>
                                                Membership &amp; Buah Tangan
                                            </span>
                                        </Link>

                                        {user.role === 'merchant' && (
                                            <Link
                                                href="/merchant/dashboard"
                                                className="block px-3 py-2 text-xs font-extrabold text-secondary-800 bg-secondary-50/70 hover:bg-secondary-100 rounded-xl transition-colors"
                                            >
                                                <span className="inline-flex items-center gap-2">
                                                    <span className="material-symbols-outlined text-base text-secondary-700">storefront</span>
                                                    Buka Studio Merchant
                                                </span>
                                            </Link>
                                        )}

                                        {user.role === 'admin' && (
                                            <>
                                                <Link
                                                    href="/spot/submit"
                                                    className="block px-3 py-2 text-xs font-bold text-secondary-800 hover:bg-secondary-50 rounded-xl transition-colors"
                                                >
                                                    <span className="inline-flex items-center gap-2">
                                                        <span className="material-symbols-outlined text-base text-secondary-600">add_location_alt</span>
                                                        Tambah Tempat Baru
                                                    </span>
                                                </Link>
                                                <Link
                                                    href="/admin/dashboard"
                                                    className="block px-3 py-2 text-xs font-extrabold text-ink-900 bg-pastel-peach/60 hover:bg-pastel-peach rounded-xl transition-colors"
                                                >
                                                    <span className="inline-flex items-center gap-2">
                                                        <span className="material-symbols-outlined text-base text-primary">shield</span>
                                                        Pusat Kendali Admin
                                                    </span>
                                                </Link>
                                            </>
                                        )}

                                        <div className="border-t border-ink-200 mt-1 pt-1">
                                            <Link
                                                href="/logout"
                                                method="post"
                                                as="button"
                                                className="block w-full text-left px-3 py-2 text-xs font-bold text-red-600 hover:bg-red-50 rounded-xl transition-colors cursor-pointer"
                                            >
                                                <span className="inline-flex items-center gap-2">
                                                    <span className="material-symbols-outlined text-base">logout</span>
                                                    Keluar
                                                </span>
                                            </Link>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    ) : (
                        <Link
                            href="/login?direct=1"
                            className="hidden md:flex items-center gap-2 h-10 px-5 rounded-full bg-primary text-white font-bold text-sm hover:bg-primary/90 transition-colors shadow-md shadow-primary/20"
                        >
                            <span className="material-symbols-outlined text-lg">login</span>
                            Login
                        </Link>
                    )}
                </div>
            </div>

            {/* Mobile Search Dropdown */}
            {showSearch && mobileSearchOpen && (
                <div className="lg:hidden px-4 pb-3 animate-slideDown">
                    <div className="glass-search flex items-center w-full h-11 px-4 rounded-2xl transition-all duration-300 border border-ink-200">
                        <span className="material-symbols-outlined text-primary/60 mr-2" style={{ fontSize: '20px' }}>
                            search
                        </span>
                        <input
                            className="w-full bg-transparent border-none focus:ring-0 text-sm placeholder:text-ink-400 font-medium outline-none"
                            placeholder="Cari kuliner di peta... (Enter)"
                            type="text"
                            autoFocus
                            value={searchVal}
                            onChange={(e) => setSearchVal(e.target.value)}
                            onKeyDown={handleKeyDown}
                        />
                    </div>
                </div>
            )}
        </header>
    );
}
