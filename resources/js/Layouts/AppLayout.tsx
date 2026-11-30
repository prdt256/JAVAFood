import React, { ReactNode, Suspense, lazy } from 'react';
import { usePage } from '@inertiajs/react';
import Header from '@/Components/Header';
import Footer from '@/Components/Footer';
import MobileBottomNav from '@/Components/MobileBottomNav';

const ProfileFloatingCs = lazy(() => import('@/Components/ProfileFloatingCs'));

interface AppLayoutProps {
    children: ReactNode;
    showSearch?: boolean;
    showFooter?: boolean;
    showMobileNav?: boolean;
    activeTab?: string;
}

export default function AppLayout({
    children,
    showSearch = true,
    showFooter = true,
    showMobileNav = true,
    activeTab = 'home',
}: AppLayoutProps) {
    const { url } = usePage();
    const isProfilePage = url.startsWith('/profile');

    return (
        <div className="relative flex min-h-dvh flex-col overflow-x-clip">
            <Header showSearch={showSearch} activeTab={activeTab} />
            <main className="flex flex-1 flex-col pb-17 md:pb-0">{children}</main>
            {showFooter && <Footer />}
            {isProfilePage && (
                <Suspense fallback={null}>
                    <ProfileFloatingCs />
                </Suspense>
            )}
            {showMobileNav && <MobileBottomNav activeTab={activeTab} />}
        </div>
    );
}
