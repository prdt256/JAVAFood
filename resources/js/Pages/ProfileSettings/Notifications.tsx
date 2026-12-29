import React, { useState } from 'react';
import { Head, Link, router, usePage } from '@inertiajs/react';
import AppLayout from '@/Layouts/AppLayout';

export default function Notifications() {
    const { auth, flash } = usePage<any>().props;
    const notifications: any[] = auth?.notifications || [];
    const unreadCount: number = auth?.unread_notifications_count || 0;
    const user = auth?.user;
    const isPaid = user?.subscription_tier === 'paid';
    const [resendingInvoiceId, setResendingInvoiceId] = useState<string | null>(null);

    const handleResendReceipt = (invoiceId: string) => {
        setResendingInvoiceId(invoiceId);
        router.post(
            `/transactions/${invoiceId}/resend-receipt`,
            {},
            {
                preserveScroll: true,
                onFinish: () => setResendingInvoiceId(null),
            }
        );
    };

    const [settings, setSettings] = useState(() => {
        if (typeof window !== 'undefined') {
            try {
                const saved = window.localStorage.getItem('javafood_notif_prefs');
                if (saved) return JSON.parse(saved);
            } catch {
                // ignore storage parse error
            }
        }
        return {
            promo: true,
            order: true,
            review: true,
        };
    });

    const toggle = (key: 'promo' | 'order' | 'review') => {
        setSettings((prev: { promo: boolean; order: boolean; review: boolean }) => {
            const next = { ...prev, [key]: !prev[key] };
            try {
                window.localStorage.setItem('javafood_notif_prefs', JSON.stringify(next));
            } catch {
                // ignore storage quota error
            }
            return next;
        });
    };

    const handleMarkAllRead = () => {
        router.post('/notifications/read-all', {}, { preserveScroll: true });
    };

    return (
        <>
            <Head title="Notifikasi & Tanda Terima" />
            <div className="flex-1 max-w-3xl w-full mx-auto px-6 py-8 space-y-6">
                <div className="flex items-center justify-between gap-4">
                    <div className="flex items-center gap-4">
                        <Link
                            href="/profile"
                            className="w-10 h-10 rounded-full border border-ink-300 flex items-center justify-center hover:bg-ink-100 transition-colors"
                        >
                            <span className="material-symbols-outlined text-ink-500">arrow_back</span>
                        </Link>
                        <div>
                            <h1 className="font-display text-2xl font-bold text-ink-900">
                                Notifikasi &amp; Tanda Terima
                            </h1>
                            <p className="text-xs text-ink-500">
                                Bukti transaksi membership, perubahan status paket, dan pemberitahuan akun
                            </p>
                        </div>
                    </div>

                    {unreadCount > 0 && (
                        <button
                            type="button"
                            onClick={handleMarkAllRead}
                            className="px-4 py-2 rounded-xl bg-primary text-white text-xs font-bold hover:bg-primary/90 transition"
                        >
                            Tandai Semua Dibaca ({unreadCount})
                        </button>
                    )}
                </div>

                {flash?.success && (
                    <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-300 text-emerald-950 text-xs sm:text-sm font-bold flex items-center gap-2.5">
                        <span className="material-symbols-outlined text-emerald-600 text-xl shrink-0">check_circle</span>
                        <span>{flash.success}</span>
                    </div>
                )}

                {flash?.error && (
                    <div className="p-4 rounded-2xl bg-red-50 border border-red-300 text-red-900 text-xs sm:text-sm font-bold flex items-center gap-2.5">
                        <span className="material-symbols-outlined text-red-600 text-xl shrink-0">error</span>
                        <span>{flash.error}</span>
                    </div>
                )}

                {/* Daftar Tanda Terima & Riwayat Status */}
                <div className="bg-surface rounded-3xl border border-ink-300 p-6 shadow-sm space-y-4">
                    <div className="flex items-center justify-between border-b border-ink-200 pb-3">
                        <div className="flex items-center gap-2">
                            <span className="material-symbols-outlined text-primary">receipt_long</span>
                            <h2 className="font-display text-base font-bold text-ink-900">
                                Riwayat Tanda Terima &amp; Status Membership
                            </h2>
                        </div>
                        <span className="text-xs font-bold text-ink-500">{notifications.length} catatan</span>
                    </div>

                    {notifications.length > 0 ? (
                        <div className="space-y-3">
                            {notifications.map((notif: any) => {
                                const d = notif.data || {};
                                const isUnread = !notif.read_at;
                                const isReceipt = d.category === 'receipt' || d.category === 'membership_receipt';
                                const isPending = d.category === 'payment_pending';
                                const isRejected = d.category === 'payment_rejected';
                                return (
                                    <div
                                        key={notif.id}
                                        className={`p-4 rounded-2xl border transition-all ${
                                            isUnread
                                                ? 'border-amber-400 bg-amber-50/50'
                                                : 'border-ink-200 bg-background-light'
                                        }`}
                                    >
                                        <div className="flex items-start justify-between gap-3">
                                            <div className="flex items-start gap-3">
                                                <div
                                                    className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                                                        isReceipt
                                                            ? 'bg-emerald-100 text-emerald-700'
                                                            : isPending
                                                              ? 'bg-amber-100 text-amber-800'
                                                              : isRejected
                                                                ? 'bg-red-100 text-red-700'
                                                                : 'bg-primary/10 text-primary'
                                                    }`}
                                                >
                                                    <span className="material-symbols-outlined">
                                                        {isReceipt
                                                            ? 'verified'
                                                            : isPending
                                                              ? 'pending_actions'
                                                              : isRejected
                                                                ? 'cancel'
                                                                : 'notifications_active'}
                                                    </span>
                                                </div>
                                                <div>
                                                    <div className="flex items-center gap-2">
                                                        <h3 className="font-bold text-sm text-ink-900">
                                                            {d.title || 'Pemberitahuan Akun'}
                                                        </h3>
                                                        {isUnread && (
                                                            <span className="px-2 py-0.5 rounded-full bg-amber-300 text-amber-950 text-[10px] font-extrabold">
                                                                Baru
                                                            </span>
                                                        )}
                                                    </div>
                                                    <p className="text-xs text-ink-600 mt-1 leading-relaxed">
                                                        {d.message}
                                                    </p>
                                                </div>
                                            </div>
                                            <span className="text-[11px] text-ink-400 shrink-0">{notif.created_at}</span>
                                        </div>

                                        {d.invoice_id && (
                                            <div className="mt-3 space-y-2.5">
                                                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs bg-white p-3 rounded-xl border border-ink-200">
                                                    <div>
                                                        <span className="text-[10px] uppercase font-bold text-ink-400 block">
                                                            No. Tanda Terima
                                                        </span>
                                                        <span className="font-mono font-bold text-ink-900">
                                                            {d.invoice_id}
                                                        </span>
                                                    </div>
                                                    <div>
                                                        <span className="text-[10px] uppercase font-bold text-ink-400 block">
                                                            Paket / Item
                                                        </span>
                                                        <span className="font-bold text-primary">
                                                            {d.plan_name || '-'}
                                                        </span>
                                                    </div>
                                                    <div>
                                                        <span className="text-[10px] uppercase font-bold text-ink-400 block">
                                                            Pembayaran
                                                        </span>
                                                        <span className="font-bold text-emerald-700">
                                                            {d.amount
                                                                ? `${typeof d.amount === 'number' ? `Rp ${d.amount.toLocaleString('id-ID')}` : d.amount} (${d.payment_method || 'QRIS'})`
                                                                : d.payment_method || 'Gratis'}
                                                        </span>
                                                    </div>
                                                    <div>
                                                        <span className="text-[10px] uppercase font-bold text-ink-400 block">
                                                            Berlaku Hingga
                                                        </span>
                                                        <span className="font-bold text-ink-800">
                                                            {d.expires_at || '-'}
                                                        </span>
                                                    </div>
                                                </div>

                                                {isReceipt && (
                                                    <div className="flex justify-end">
                                                        <button
                                                            type="button"
                                                            onClick={() => handleResendReceipt(d.invoice_id)}
                                                            disabled={resendingInvoiceId === d.invoice_id}
                                                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-primary/10 hover:bg-primary/20 text-primary text-xs font-bold transition-colors cursor-pointer disabled:opacity-50"
                                                        >
                                                            <span className="material-symbols-outlined text-[15px]">mail</span>
                                                            <span>
                                                                {resendingInvoiceId === d.invoice_id
                                                                    ? 'Mengirim Struk...'
                                                                    : 'Kirim Ulang Struk ke Email'}
                                                            </span>
                                                        </button>
                                                    </div>
                                                )}
                                            </div>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    ) : (
                        <div className="p-6 rounded-2xl bg-background-light border border-ink-200 text-center space-y-2">
                            <span className="material-symbols-outlined text-3xl text-primary">workspace_premium</span>
                            <p className="text-sm font-bold text-ink-900">
                                Status Saat Ini: {isPaid ? 'Member Aktif' : 'Paket Gratis'}
                            </p>
                            <p className="text-xs text-ink-500 max-w-md mx-auto">
                                Belum ada riwayat transaksi baru. Saat Anda mengaktifkan atau mengubah paket Membership, tanda terima resmi (Invoice) akan langsung muncul di halaman ini.
                            </p>
                            <Link
                                href="/membership"
                                className="inline-block mt-2 px-4 py-2 rounded-xl bg-primary text-white text-xs font-bold"
                            >
                                Lihat Paket Membership
                            </Link>
                        </div>
                    )}
                </div>

                {/* Pengaturan Preferensi Notifikasi */}
                <div className="bg-surface rounded-3xl border border-ink-300 p-6 shadow-sm space-y-5">
                    <h2 className="font-display text-base font-bold text-ink-900 border-b border-ink-200 pb-3">
                        Pengaturan Pemberitahuan
                    </h2>

                    <div className="flex items-center justify-between">
                        <div>
                            <h3 className="font-display font-bold text-sm text-ink-900">
                                Tanda Terima &amp; Status Membership
                            </h3>
                            <p className="text-xs text-ink-500">
                                Bukti pembayaran langganan, masa aktif paket, dan klaim buah tangan
                            </p>
                        </div>
                        <button
                            onClick={() => toggle('order')}
                            className={`w-12 h-6 rounded-full transition-colors relative ${
                                settings.order ? 'bg-primary' : 'bg-ink-200'
                            }`}
                        >
                            <span
                                className={`absolute top-1 left-1 w-4 h-4 rounded-full bg-white transition-transform ${
                                    settings.order ? 'translate-x-6' : 'translate-x-0'
                                }`}
                            />
                        </button>
                    </div>

                    <hr className="border-ink-200" />

                    <div className="flex items-center justify-between">
                        <div>
                            <h3 className="font-display font-bold text-sm text-ink-900">Promo &amp; Rekomendasi Kuliner</h3>
                            <p className="text-xs text-ink-500">Info voucher diskon member dan tempat makan populer</p>
                        </div>
                        <button
                            onClick={() => toggle('promo')}
                            className={`w-12 h-6 rounded-full transition-colors relative ${
                                settings.promo ? 'bg-primary' : 'bg-ink-200'
                            }`}
                        >
                            <span
                                className={`absolute top-1 left-1 w-4 h-4 rounded-full bg-white transition-transform ${
                                    settings.promo ? 'translate-x-6' : 'translate-x-0'
                                }`}
                            />
                        </button>
                    </div>

                    <hr className="border-ink-200" />

                    <div className="flex items-center justify-between">
                        <div>
                            <h3 className="font-display font-bold text-sm text-ink-900">Balasan Ulasan</h3>
                            <p className="text-xs text-ink-500">Pemberitahuan saat pemilik toko membalas ulasan Anda</p>
                        </div>
                        <button
                            onClick={() => toggle('review')}
                            className={`w-12 h-6 rounded-full transition-colors relative ${
                                settings.review ? 'bg-primary' : 'bg-ink-200'
                            }`}
                        >
                            <span
                                className={`absolute top-1 left-1 w-4 h-4 rounded-full bg-white transition-transform ${
                                    settings.review ? 'translate-x-6' : 'translate-x-0'
                                }`}
                            />
                        </button>
                    </div>
                </div>
            </div>
        </>
    );
}

Notifications.layout = (page: React.ReactNode) => (
    <AppLayout activeTab="profile" showFooter={false}>
        {page}
    </AppLayout>
);
