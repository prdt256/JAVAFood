import React from 'react';
import { Link, usePage } from '@inertiajs/react';

interface MobileBottomNavProps {
    activeTab?: string;
}

const navItems = [
    { id: 'home', icon: 'home', label: 'Beranda', href: '/' },
    { id: 'explore', icon: 'map', label: 'Peta', href: '/jelajah' },
    { id: 'about', icon: 'auto_stories', label: 'Tentang', href: '/about' },
    { id: 'favorites', icon: 'favorite', label: 'Favorit', href: '/favorites' },
    { id: 'profile', icon: 'account_circle', label: 'Profil', href: '/profile' },
];

export default function MobileBottomNav({ activeTab = 'home' }: MobileBottomNavProps) {
    const { url, props } = usePage<any>();
    const { auth } = props;

    const resolvedActiveTab = React.useMemo(() => {
        if (url.startsWith('/jelajah') || url.startsWith('/spot')) return 'explore';
        if (url.startsWith('/about')) return 'about';
        if (url.startsWith('/favorites')) return 'favorites';
        if (url.startsWith('/profile') || url.startsWith('/membership')) return 'profile';
        if (url === '/' || url.startsWith('/?')) return 'home';
        return activeTab;
    }, [url, activeTab]);

    return (
        <nav className="fixed bottom-0 left-0 right-0 z-50 md:hidden" aria-label="Navigasi seluler">
            <div
                style={{
                    background: 'rgba(250, 243, 229, 0.94)',
                    backdropFilter: 'blur(20px) saturate(180%)',
                    WebkitBackdropFilter: 'blur(20px) saturate(180%)',
                    borderTop: '1px solid color-mix(in srgb, var(--color-primary) 10%, transparent)',
                    boxShadow: '0 -4px 30px rgba(0, 0, 0, 0.06)',
                }}
                className="flex h-17 w-full items-center justify-around px-1.5 pb-safe"
            >
                {navItems.map((item) => {
                    const isActive = resolvedActiveTab === item.id;
                    const profileNeedsAuth = item.id === 'profile' && !auth?.user;
                    const href = profileNeedsAuth ? '/login?direct=1' : item.href;

                    return (
                        <Link
                            key={item.id}
                            href={href}
                            prefetch={item.id !== 'favorites' && item.id !== 'profile'}
                            className="relative flex flex-col items-center justify-center gap-0.5 py-1 px-2.5 rounded-2xl transition-all duration-200"
                            style={{
                                minWidth: '58px',
                                background: isActive ? 'color-mix(in srgb, var(--color-primary) 10%, transparent)' : 'transparent',
                                transform: isActive ? 'translateY(-2px)' : 'translateY(0)',
                            }}
                        >
                            <span
                                className="absolute -top-1 left-1/2 w-5 h-1 rounded-full transition-all duration-200 ease-out"
                                style={{
                                    background: 'linear-gradient(90deg, var(--color-primary-500), var(--color-primary-300))',
                                    opacity: isActive ? 1 : 0,
                                    transform: isActive ? 'translateX(-50%) translateY(0)' : 'translateX(-50%) translateY(4px)',
                                }}
                            />
                            <span
                                className={`material-symbols-outlined transition-colors duration-200 ${isActive ? 'fill-icon' : ''}`}
                                style={{
                                    fontSize: '23px',
                                    color: isActive ? 'var(--color-primary)' : 'var(--color-ink-600)',
                                }}
                            >
                                {item.icon}
                            </span>
                            <span
                                className="transition-all duration-200"
                                style={{
                                    fontSize: '10.5px',
                                    fontWeight: isActive ? 700 : 600,
                                    color: isActive ? 'var(--color-primary)' : 'var(--color-ink-600)',
                                }}
                            >
                                {item.label}
                            </span>
                        </Link>
                    );
                })}
            </div>
        </nav>
    );
}
