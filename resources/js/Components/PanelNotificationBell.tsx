import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link, router, usePage } from '@inertiajs/react';

interface PanelNotificationBellProps {
    theme?: 'light' | 'dark';
    panelRole?: 'admin' | 'merchant';
}

interface NotificationRecord {
    id: string;
    data?: {
        category?: string;
        title?: string;
        message?: string;
        action_url?: string;
    };
    read_at?: string | null;
    created_at?: string;
}

function getNotifVisual(category?: string): { icon: string; lightBg: string; darkBg: string; darkColor: string } {
    switch (category) {
        case 'spot_approved':
        case 'receipt':
        case 'membership_receipt':
            return {
                icon: category === 'spot_approved' ? 'check_circle' : 'receipt_long',
                lightBg: 'bg-emerald-100 text-emerald-700',
                darkBg: 'rgba(47,143,87,.22)',
                darkColor: '#8ff0b4',
            };
        case 'spot_rejected':
        case 'payment_rejected':
            return {
                icon: 'cancel',
                lightBg: 'bg-red-100 text-red-700',
                darkBg: 'rgba(217,100,90,.22)',
                darkColor: '#ff8a68',
            };
        case 'spot_pending':
        case 'payment_pending':
            return {
                icon: category === 'spot_pending' ? 'storefront' : 'payments',
                lightBg: 'bg-amber-100 text-amber-800',
                darkBg: 'rgba(224,138,62,.22)',
                darkColor: 'var(--color-admin-accent)',
            };
        case 'review_new':
            return {
                icon: 'rate_review',
                lightBg: 'bg-chip text-primary',
                darkBg: 'rgba(224,138,62,.18)',
                darkColor: 'var(--color-admin-accent)',
            };
        case 'support_reply':
            return {
                icon: 'support_agent',
                lightBg: 'bg-amber-100 text-amber-900',
                darkBg: 'rgba(224,138,62,.22)',
                darkColor: 'var(--color-admin-accent)',
            };
        default:
            return {
                icon: 'notifications_active',
                lightBg: 'bg-primary/10 text-primary',
                darkBg: 'rgba(224,138,62,.18)',
                darkColor: 'var(--color-admin-accent)',
            };
    }
}

export default function PanelNotificationBell({
    theme = 'light',
    panelRole = 'merchant',
}: PanelNotificationBellProps) {
    const { auth } = usePage<any>().props;
    const [open, setOpen] = useState(false);
    const [toastNotif, setToastNotif] = useState<NotificationRecord | null>(null);
    const containerRef = useRef<HTMLDivElement>(null);
    const prevUnreadRef = useRef<number | null>(null);

    const notifications: NotificationRecord[] = auth?.notifications || [];
    const unreadCount: number = auth?.unread_notifications_count || 0;
    const isDark = theme === 'dark';

    useEffect(() => {
        if (prevUnreadRef.current !== null && unreadCount > prevUnreadRef.current) {
            const newest = notifications.find((n) => !n.read_at) || notifications[0];
            if (newest) {
                setToastNotif(newest);
            }
        }
        prevUnreadRef.current = unreadCount;
    }, [unreadCount, notifications]);

    useEffect(() => {
        if (!toastNotif) return;
        const timer = window.setTimeout(() => setToastNotif(null), 6500);
        return () => window.clearTimeout(timer);
    }, [toastNotif]);

    useEffect(() => {
        if (!open) return;

        const handleOutsideClick = (event: MouseEvent) => {
            if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
                setOpen(false);
            }
        };

        const handleEscape = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                setOpen(false);
            }
        };

        document.addEventListener('mousedown', handleOutsideClick);
        document.addEventListener('keydown', handleEscape);
        return () => {
            document.removeEventListener('mousedown', handleOutsideClick);
            document.removeEventListener('keydown', handleEscape);
        };
    }, [open]);

    const handleMarkAllRead = () => {
        router.post('/notifications/read-all', {}, { preserveScroll: true });
    };

    const resolveFallbackUrl = (category?: string): string => {
        if (panelRole === 'admin') {
            if (category === 'spot_pending') return '/admin/dashboard?tab=pending';
            if (category === 'payment_pending') return '/admin/dashboard?tab=transactions';
            if (category === 'support_reply') return '/admin/dashboard?tab=support';
            return '/admin/dashboard?tab=logs';
        }
        if (category === 'spot_approved' || category === 'spot_rejected') return '/merchant/shops';
        if (category === 'receipt' || category === 'payment_rejected' || category === 'payment_pending') return '/merchant/payments';
        if (category === 'membership_receipt' || category === 'buah_tangan' || category === 'vip_audit' || category === 'status') return '/merchant/membership';
        if (category === 'support_reply') return '/profile#cs';
        if (category === 'review_new') return '/merchant/dashboard';
        return '/merchant/logs';
    };

    return (
        <div ref={containerRef} className="relative">
            <button
                type="button"
                onClick={() => setOpen((prev) => !prev)}
                aria-label="Notifikasi"
                title="Notifikasi"
                className={
                    isDark
                        ? 'relative flex items-center justify-center cursor-pointer transition-opacity hover:opacity-90'
                        : 'relative h-9 w-9 rounded-xl flex items-center justify-center text-ink-600 bg-ink-100 hover:bg-ink-200 transition-colors cursor-pointer'
                }
                style={
                    isDark
                        ? {
                              width: 40,
                              height: 40,
                              borderRadius: 13,
                              background: 'var(--color-admin-surface)',
                              border: '1px solid var(--color-admin-line)',
                              color: 'var(--color-admin-ink)',
                          }
                        : undefined
                }
            >
                <span className="material-symbols-outlined" style={{ fontSize: 20 }}>
                    notifications
                </span>
                {unreadCount > 0 && (
                    <span
                        className="absolute -top-1 -right-1 min-w-4.5 h-4.5 px-1 bg-red-500 text-white text-[10px] font-black rounded-full flex items-center justify-center"
                        style={{
                            border: isDark ? '2px solid var(--color-admin-bg)' : '2px solid #fff',
                        }}
                    >
                        {unreadCount > 9 ? '9+' : unreadCount}
                    </span>
                )}
            </button>

            {open && (
                <div
                    className={
                            isDark
                                ? 'absolute right-0 top-full mt-2 w-80 sm:w-96 rounded-2xl shadow-2xl overflow-hidden z-50'
                                : 'absolute right-0 top-full mt-2 w-80 sm:w-96 bg-surface border border-ink-300 rounded-2xl shadow-2xl overflow-hidden z-50'
                        }
                        style={
                            isDark
                                ? {
                                      background: 'var(--color-admin-surface)',
                                      border: '1px solid var(--color-admin-line)',
                                      color: 'var(--color-admin-ink)',
                                  }
                                : undefined
                        }
                    >
                        {/* Header */}
                        <div
                            className={
                                isDark
                                    ? 'px-4 py-3 flex items-center justify-between gap-2'
                                    : 'px-4 py-3 border-b border-ink-200 bg-ink-100/60 flex items-center justify-between gap-2'
                            }
                            style={
                                isDark
                                    ? {
                                          borderBottom: '1px solid var(--color-admin-line)',
                                          background: 'var(--color-admin-bg)',
                                      }
                                    : undefined
                            }
                        >
                            <div>
                                <h3
                                    className={isDark ? 'text-xs font-extrabold uppercase tracking-wider' : 'text-xs font-extrabold uppercase tracking-wider text-ink-900'}
                                >
                                    Notifikasi {panelRole === 'admin' ? 'Admin' : 'Merchant'}
                                </h3>
                                <p
                                    className={isDark ? 'text-[11px]' : 'text-[11px] text-ink-500'}
                                    style={isDark ? { color: 'var(--color-admin-mut)' } : undefined}
                                >
                                    {unreadCount > 0 ? `${unreadCount} notifikasi belum dibaca` : 'Semua notifikasi sudah dibaca'}
                                </p>
                            </div>
                            {unreadCount > 0 && (
                                <button
                                    type="button"
                                    onClick={handleMarkAllRead}
                                    className={isDark ? 'text-[11px] font-bold hover:underline cursor-pointer' : 'text-[11px] font-bold text-primary hover:underline cursor-pointer'}
                                    style={isDark ? { color: 'var(--color-admin-accent)', background: 'none', border: 'none' } : undefined}
                                >
                                    Tandai Dibaca
                                </button>
                            )}
                        </div>

                        {/* List */}
                        <div
                            className={isDark ? 'max-h-96 overflow-y-auto' : 'max-h-96 overflow-y-auto divide-y divide-ink-200'}
                        >
                            {notifications.length === 0 ? (
                                <div className="p-8 text-center">
                                    <span
                                        className="material-symbols-outlined text-3xl mb-1 block"
                                        style={{ color: isDark ? 'var(--color-admin-mut)' : undefined, opacity: 0.6 }}
                                    >
                                        notifications_none
                                    </span>
                                    <p
                                        className={isDark ? 'text-xs' : 'text-xs text-ink-500'}
                                        style={isDark ? { color: 'var(--color-admin-mut)' } : undefined}
                                    >
                                        Belum ada notifikasi masuk.
                                    </p>
                                </div>
                            ) : (
                                notifications.map((notif) => {
                                    const d = notif.data || {};
                                    const isUnread = !notif.read_at;
                                    const visual = getNotifVisual(d.category);
                                    const targetUrl = d.action_url || resolveFallbackUrl(d.category);

                                    const content = (
                                        <div
                                            className={`p-3.5 text-xs transition-colors ${
                                                !isDark
                                                    ? isUnread
                                                        ? 'bg-amber-50/70 hover:bg-amber-50'
                                                        : 'bg-surface hover:bg-ink-50/70'
                                                    : ''
                                            }`}
                                            style={
                                                isDark
                                                    ? {
                                                          background: isUnread ? 'rgba(224,138,62,.09)' : 'transparent',
                                                          borderBottom: '1px solid var(--color-admin-line)',
                                                      }
                                                    : undefined
                                            }
                                        >
                                            <div className="flex items-start gap-2.5">
                                                <div
                                                    className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${
                                                        !isDark ? visual.lightBg : ''
                                                    }`}
                                                    style={
                                                        isDark
                                                            ? {
                                                                  background: visual.darkBg,
                                                                  color: visual.darkColor,
                                                              }
                                                            : undefined
                                                    }
                                                >
                                                    <span className="material-symbols-outlined text-base">{visual.icon}</span>
                                                </div>
                                                <div className="flex-1 min-w-0">
                                                    <div className="flex items-center justify-between gap-2">
                                                        <p
                                                            className={`font-bold truncate ${!isDark ? 'text-ink-900' : ''}`}
                                                            style={isDark ? { color: 'var(--color-admin-ink)' } : undefined}
                                                        >
                                                            {d.title || 'Notifikasi'}
                                                        </p>
                                                        {isUnread && (
                                                            <span
                                                                className="w-2 h-2 rounded-full shrink-0"
                                                                style={{
                                                                    background: isDark ? 'var(--color-admin-accent)' : 'var(--color-primary-500, #b5471f)',
                                                                }}
                                                            />
                                                        )}
                                                    </div>
                                                    {d.message && (
                                                        <p
                                                            className={`text-[11px] leading-relaxed mt-0.5 ${!isDark ? 'text-ink-600' : ''}`}
                                                            style={isDark ? { color: 'var(--color-admin-mut)' } : undefined}
                                                        >
                                                            {d.message}
                                                        </p>
                                                    )}
                                                    <p
                                                        className={`text-[10px] mt-1 ${!isDark ? 'text-ink-400' : ''}`}
                                                        style={isDark ? { color: 'var(--color-admin-mut)', opacity: 0.8 } : undefined}
                                                    >
                                                        {notif.created_at}
                                                    </p>
                                                </div>
                                            </div>
                                        </div>
                                    );

                                    if (targetUrl) {
                                        return (
                                            <Link
                                                key={notif.id}
                                                href={targetUrl}
                                                onClick={() => setOpen(false)}
                                                className="block"
                                                style={{ textDecoration: 'none' }}
                                            >
                                                {content}
                                            </Link>
                                        );
                                    }

                                    return <div key={notif.id}>{content}</div>;
                                })
                            )}
                        </div>
                    </div>
            )}

            {/* Live Incoming Notification Toast (portaled to body so header backdrop-filter never clips it) */}
            {toastNotif &&
                typeof document !== 'undefined' &&
                createPortal(
                    <div
                        className="fixed bottom-5 right-5 z-90 w-80 sm:w-96 rounded-2xl shadow-2xl p-4 flex items-start gap-3 animate-slideDown"
                        style={
                            isDark
                                ? {
                                      background: 'var(--color-admin-surface)',
                                      border: '1.5px solid var(--color-admin-accent)',
                                      color: 'var(--color-admin-ink)',
                                  }
                                : {
                                      background: '#fff',
                                      border: '1.5px solid var(--color-primary-500, #b5471f)',
                                      color: '#1c1917',
                                  }
                        }
                    >
                        <span
                            className="material-symbols-outlined text-xl shrink-0 mt-0.5"
                            style={{ color: isDark ? 'var(--color-admin-accent)' : 'var(--color-primary-500, #b5471f)' }}
                        >
                            notifications_active
                        </span>
                        <Link
                            href={toastNotif.data?.action_url || resolveFallbackUrl(toastNotif.data?.category)}
                            onClick={() => setToastNotif(null)}
                            className="flex-1 min-w-0"
                            style={{ textDecoration: 'none', color: 'inherit' }}
                        >
                            <p className="text-[10px] font-extrabold uppercase tracking-wider opacity-70">Notifikasi Baru</p>
                            <p className="text-xs font-bold truncate mt-0.5">{toastNotif.data?.title || 'Pemberitahuan baru'}</p>
                            {toastNotif.data?.message && (
                                <p className="text-[11px] opacity-80 line-clamp-2 mt-0.5">{toastNotif.data.message}</p>
                            )}
                        </Link>
                        <button
                            type="button"
                            onClick={() => setToastNotif(null)}
                            className="opacity-60 hover:opacity-100 cursor-pointer shrink-0"
                            style={{ background: 'none', border: 'none', color: 'inherit' }}
                            aria-label="Tutup notifikasi"
                        >
                            <span className="material-symbols-outlined text-base">close</span>
                        </button>
                    </div>,
                    document.body
                )}
        </div>
    );
}
