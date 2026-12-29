import React, { useState } from 'react';
import { Head, Link, router, usePage } from '@inertiajs/react';
import MerchantLayout from '@/Layouts/MerchantLayout';

interface TransactionEntry {
    id: number;
    order_id: string;
    type?: 'spot_promotion' | 'membership' | string;
    package_name?: string | null;
    payment_method?: string | null;
    sender_note?: string | null;
    admin_note?: string | null;
    status: string;
    amount: string;
    created_at: string;
    paid_at: string | null;
    culinary_spot?: { name: string } | null;
}

export default function Payments() {
    const { transactions, flash } = usePage<{
        transactions: TransactionEntry[];
        flash?: { success?: string; error?: string };
    }>().props;
    const [filterStatus, setFilterStatus] = useState<string>('all');
    const [resendingOrderId, setResendingOrderId] = useState<string | null>(null);

    const handleResendReceipt = (orderId: string) => {
        setResendingOrderId(orderId);
        router.post(
            `/transactions/${orderId}/resend-receipt`,
            {},
            {
                preserveScroll: true,
                onFinish: () => setResendingOrderId(null),
            }
        );
    };

    const filtered =
        filterStatus === 'all'
            ? transactions
            : filterStatus === 'rejected'
              ? transactions.filter((t) => t.status === 'rejected' || t.status === 'failed')
              : transactions.filter((t) => t.status === filterStatus);

    const totalSpent = transactions
        .filter((t) => t.status === 'paid')
        .reduce((sum, t) => sum + Number(t.amount), 0);
    const approvedCount = transactions.filter((t) => t.status === 'paid').length;
    const pendingPayments = transactions.filter((t) => t.status === 'pending').length;

    const stats = [
        { label: 'Total Disetujui', value: `Rp ${totalSpent.toLocaleString('id-ID')}`, icon: 'account_balance_wallet' },
        { label: 'Transaksi Aktif', value: approvedCount.toString(), icon: 'verified' },
        { label: 'Menunggu Approval Admin', value: pendingPayments.toString(), icon: 'pending_actions' },
    ];

    const statusColors: Record<string, string> = {
        paid: 'bg-emerald-50 text-emerald-800 border-emerald-200',
        pending: 'bg-amber-50 text-amber-900 border-amber-300',
        rejected: 'bg-red-50 text-red-700 border-red-200',
        failed: 'bg-red-50 text-red-700 border-red-200',
    };

    const statusLabels: Record<string, string> = {
        paid: 'Lunas / Aktif',
        pending: 'Menunggu Verifikasi',
        rejected: 'Ditolak',
        failed: 'Gagal',
    };

    return (
        <>
            <Head title="Riwayat Pembayaran" />
            <div className="max-w-5xl mx-auto px-4 md:px-8 py-8">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
                    <div>
                        <h1 className="font-display text-3xl font-bold tracking-tight text-ink-900">Riwayat Pembayaran</h1>
                        <p className="text-ink-500 mt-1">
                            Pantau status persetujuan Admin untuk pengajuan Promosi Toko maupun Membership Anda
                        </p>
                    </div>
                    <Link
                        href="/merchant/promotion"
                        className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-primary hover:bg-primary/90 text-white font-bold text-xs shadow-sm transition-colors shrink-0"
                    >
                        <span className="material-symbols-outlined text-[16px]">campaign</span>
                        <span>Ajukan Promosi Baru</span>
                    </Link>
                </div>

                {flash?.success && (
                    <div className="mb-6 p-4 rounded-2xl bg-emerald-50 border border-emerald-300 text-emerald-950 text-xs sm:text-sm font-bold flex items-center gap-2.5">
                        <span className="material-symbols-outlined text-emerald-600 text-xl shrink-0">check_circle</span>
                        <span>{flash.success}</span>
                    </div>
                )}

                {flash?.error && (
                    <div className="mb-6 p-4 rounded-2xl bg-red-50 border border-red-300 text-red-900 text-xs sm:text-sm font-bold flex items-center gap-2.5">
                        <span className="material-symbols-outlined text-red-600 text-xl shrink-0">error</span>
                        <span>{flash.error}</span>
                    </div>
                )}

                {/* Stats */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
                    {stats.map((stat) => (
                        <div key={stat.label} className="bg-surface rounded-2xl border border-ink-300 p-5 flex items-center gap-4">
                            <div className="h-12 w-12 rounded-xl bg-chip text-primary flex items-center justify-center shrink-0">
                                <span className="material-symbols-outlined text-xl">{stat.icon}</span>
                            </div>
                            <div>
                                <p className="text-[11px] font-bold text-ink-400 uppercase tracking-wider">{stat.label}</p>
                                <p className="font-display text-xl font-bold text-ink-900">{stat.value}</p>
                            </div>
                        </div>
                    ))}
                </div>

                {/* Filter Tabs */}
                <div className="flex flex-wrap gap-2 mb-6">
                    {[
                        { id: 'all', label: 'Semua' },
                        { id: 'pending', label: 'Menunggu Admin' },
                        { id: 'paid', label: 'Disetujui Admin' },
                        { id: 'rejected', label: 'Ditolak' },
                    ].map((f) => {
                        const count =
                            f.id === 'all'
                                ? transactions.length
                                : f.id === 'rejected'
                                  ? transactions.filter((t) => t.status === 'rejected' || t.status === 'failed').length
                                  : transactions.filter((t) => t.status === f.id).length;

                        return (
                            <button
                                key={f.id}
                                type="button"
                                onClick={() => setFilterStatus(f.id)}
                                className={`whitespace-nowrap px-4 py-2 rounded-full text-xs font-bold transition-all cursor-pointer ${
                                    filterStatus === f.id
                                        ? 'bg-primary text-white shadow-md shadow-primary/20'
                                        : 'bg-surface border border-ink-300 text-ink-600 hover:border-primary/50'
                                }`}
                            >
                                {f.label}
                                {f.id !== 'all' && <span className="ml-1.5 opacity-75">({count})</span>}
                            </button>
                        );
                    })}
                </div>

                {/* Table */}
                <div className="bg-surface rounded-2xl border border-ink-300 shadow-sm overflow-hidden">
                    {filtered.length > 0 ? (
                        <div className="overflow-x-auto">
                            <table className="w-full text-sm text-left">
                                <thead>
                                    <tr className="bg-ink-100 text-ink-500 font-bold text-xs uppercase tracking-wider">
                                        <th className="py-4 px-5">Status</th>
                                        <th className="py-4 px-5">Order ID</th>
                                        <th className="py-4 px-5">Layanan / Toko</th>
                                        <th className="py-4 px-5">Metode</th>
                                        <th className="py-4 px-5">Nominal</th>
                                        <th className="py-4 px-5 text-right">Tanggal &amp; Struk</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {filtered.map((tx) => {
                                        const isMembership = tx.type === 'membership';
                                        const itemLabel = isMembership
                                            ? tx.package_name || 'Paket Membership'
                                            : `${tx.package_name || 'Promosi Toko'}${tx.culinary_spot?.name ? ` — ${tx.culinary_spot.name}` : ''}`;

                                        return (
                                            <tr
                                                key={tx.id}
                                                className="border-b border-ink-200 hover:bg-ink-100/40 transition-colors"
                                            >
                                                <td className="py-4 px-5">
                                                    <span
                                                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold border ${
                                                            statusColors[tx.status] || statusColors.pending
                                                        }`}
                                                    >
                                                        <span
                                                            className={`w-1.5 h-1.5 rounded-full ${
                                                                tx.status === 'paid'
                                                                    ? 'bg-emerald-600'
                                                                    : tx.status === 'pending'
                                                                      ? 'bg-amber-600'
                                                                      : 'bg-red-600'
                                                            }`}
                                                        />
                                                        {statusLabels[tx.status] || tx.status}
                                                    </span>
                                                </td>
                                                <td className="py-4 px-5 font-mono text-xs text-ink-600 font-semibold">
                                                    {tx.order_id}
                                                </td>
                                                <td className="py-4 px-5">
                                                    <div className="font-display font-bold text-ink-900">{itemLabel}</div>
                                                    {tx.admin_note && (
                                                        <p className="text-xs text-ink-500 mt-0.5 italic">
                                                            Catatan Admin: {tx.admin_note}
                                                        </p>
                                                    )}
                                                </td>
                                                <td className="py-4 px-5 text-xs text-ink-600 font-medium">
                                                    {tx.payment_method || 'Transfer Manual'}
                                                </td>
                                                <td className="py-4 px-5 font-bold text-ink-900 tabular-nums">
                                                    Rp {Number(tx.amount).toLocaleString('id-ID')}
                                                </td>
                                                <td className="py-4 px-5 text-ink-500 text-right text-xs">
                                                    <div>
                                                        {new Date(tx.created_at).toLocaleDateString('id-ID', {
                                                            day: 'numeric',
                                                            month: 'short',
                                                            year: 'numeric',
                                                        })}
                                                    </div>
                                                    {tx.status === 'paid' && (
                                                        <button
                                                            type="button"
                                                            onClick={() => handleResendReceipt(tx.order_id)}
                                                            disabled={resendingOrderId === tx.order_id}
                                                            className="mt-1.5 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-primary/10 hover:bg-primary/20 text-primary font-bold text-[11px] transition-colors cursor-pointer disabled:opacity-50"
                                                        >
                                                            <span className="material-symbols-outlined text-[14px]">mail</span>
                                                            <span>
                                                                {resendingOrderId === tx.order_id
                                                                    ? 'Mengirim...'
                                                                    : 'Kirim Struk'}
                                                            </span>
                                                        </button>
                                                    )}
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                    ) : (
                        <div className="py-16 text-center">
                            <span className="material-symbols-outlined text-5xl text-ink-200 mb-3 block">receipt_long</span>
                            <p className="text-ink-500 font-bold">Tidak ada transaksi</p>
                            <p className="text-ink-400 text-sm mt-1">
                                {filterStatus !== 'all' ? 'Coba ubah filter status' : 'Belum ada riwayat pengajuan pembayaran'}
                            </p>
                        </div>
                    )}
                </div>
            </div>
        </>
    );
}

Payments.layout = (page: React.ReactNode) => (
    <MerchantLayout activeNav="payments" pollOnly={['auth', 'transactions']}>
        {page}
    </MerchantLayout>
);
