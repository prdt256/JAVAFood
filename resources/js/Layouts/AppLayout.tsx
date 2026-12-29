import React, { ReactNode, Suspense, lazy, useEffect, useState } from 'react';
import { usePage } from '@inertiajs/react';
import Header from '@/Components/Header';
import Footer from '@/Components/Footer';
import MobileBottomNav from '@/Components/MobileBottomNav';
import { getCachedUserCoords, isGpsDeniedInSession, requestUserLocation } from '@/utils/geolocation';
import {
    consumePaymentSuccessToast,
    PAYMENT_TOAST_EVENT,
    type PaymentSuccessToast,
} from '@/utils/midtrans';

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
    const [paymentPopup, setPaymentPopup] = useState<PaymentSuccessToast | null>(null);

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

    // Option B: Request browser location early once per session with high accuracy first
    // (automatic network fallback on timeout) so Explorer & Add Shop get accurate coordinates.
    useEffect(() => {
        if (!getCachedUserCoords() && !isGpsDeniedInSession()) {
            void requestUserLocation({ highAccuracy: true, timeoutMs: 10000 });
        }
    }, []);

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

            {paymentPopup && (
                <div className="fixed bottom-20 md:bottom-6 right-4 left-4 sm:left-auto sm:w-96 z-90 rounded-2xl bg-surface border-2 border-emerald-500 shadow-2xl p-4 flex items-start gap-3 animate-slideDown">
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
