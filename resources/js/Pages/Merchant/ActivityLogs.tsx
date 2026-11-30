import React, { useState } from 'react';
import { Head, usePage } from '@inertiajs/react';
import MerchantLayout from '@/Layouts/MerchantLayout';

interface ActivityLogItem {
    id: number;
    actor_name: string;
    actor_role: string;
    is_self: boolean;
    category: string;
    action: string;
    title: string;
    description?: string | null;
    created_at?: string | null;
}

const categoryMeta: Record<string, { label: string; icon: string; badgeClass: string }> = {
    spot: { label: 'Toko & Menu', icon: 'storefront', badgeClass: 'bg-primary/10 text-primary' },
    transaction: { label: 'Promosi & Bayar', icon: 'payments', badgeClass: 'bg-amber-100 text-amber-900' },
    membership: { label: 'Membership', icon: 'workspace_premium', badgeClass: 'bg-emerald-100 text-emerald-800' },
    review: { label: 'Ulasan', icon: 'rate_review', badgeClass: 'bg-chip text-chip-ink' },
    support: { label: 'CS & Bantuan', icon: 'support_agent', badgeClass: 'bg-ink-100 text-ink-700' },
    user: { label: 'Akun', icon: 'manage_accounts', badgeClass: 'bg-ink-100 text-ink-700' },
};

export default function ActivityLogs() {
    const { logs = [] } = usePage<{ logs: ActivityLogItem[] }>().props;
    const [categoryFilter, setCategoryFilter] = useState<string>('all');
    const [searchQuery, setSearchQuery] = useState('');

    const filteredLogs = logs.filter((log) => {
        if (categoryFilter !== 'all' && log.category !== categoryFilter) return false;
        const q = searchQuery.trim().toLowerCase();
        if (!q) return true;
        return `${log.title} ${log.description || ''} ${log.actor_name} ${log.category}`.toLowerCase().includes(q);
    });

    return (
        <>
            <Head title="Log Aktivitas Merchant" />
            <div className="max-w-5xl mx-auto px-4 md:px-8 py-8 space-y-6">
                <div>
                    <h1 className="font-display text-3xl font-bold tracking-tight text-ink-900">Log Aktivitas</h1>
                    <p className="text-ink-500 mt-1 text-sm">
                        Riwayat semua perubahan toko, pengajuan promosi, balasan ulasan, serta keputusan verifikasi dari Admin.
                    </p>
                </div>

                {/* Filters & Search */}
                <div className="bg-surface rounded-2xl border border-ink-300 p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
                    <div className="flex flex-wrap gap-2">
                        {[
                            { id: 'all', label: `Semua (${logs.length})` },
                            { id: 'spot', label: 'Toko & Menu' },
                            { id: 'transaction', label: 'Promosi & Bayar' },
                            { id: 'membership', label: 'Membership' },
                            { id: 'review', label: 'Ulasan' },
                        ].map((f) => (
                            <button
                                key={f.id}
                                type="button"
                                onClick={() => setCategoryFilter(f.id)}
                                className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer ${
                                    categoryFilter === f.id
                                        ? 'bg-primary text-white shadow-sm'
                                        : 'bg-background-light border border-ink-300 text-ink-600 hover:border-primary/50'
                                }`}
                            >
                                {f.label}
                            </button>
                        ))}
                    </div>

                    <div className="relative w-full md:w-72">
                        <span className="material-symbols-outlined text-ink-400 text-lg absolute left-3 top-1/2 -translate-y-1/2">
                            search
                        </span>
                        <input
                            type="text"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            placeholder="Cari riwayat aktivitas..."
                            className="w-full pl-9 pr-3 py-2 rounded-xl border border-ink-300 bg-background-light text-xs font-medium text-ink-900 outline-none focus:border-primary"
                        />
                    </div>
                </div>

                {/* Log List */}
                {filteredLogs.length === 0 ? (
                    <div className="bg-surface rounded-2xl border border-ink-300 p-14 text-center">
                        <div className="h-16 w-16 bg-chip rounded-2xl flex items-center justify-center mx-auto mb-3 text-primary">
                            <span className="material-symbols-outlined text-3xl">history</span>
                        </div>
                        <h3 className="font-display text-lg font-bold text-ink-900">Belum Ada Catatan Log</h3>
                        <p className="text-xs text-ink-500 mt-1 max-w-md mx-auto">
                            Setiap kali Anda mendaftarkan toko, memperbarui menu, mengajukan promosi, atau menerima persetujuan Admin, aktivitasnya akan tercatat otomatis di sini.
                        </p>
                    </div>
                ) : (
                    <div className="space-y-3">
                        {filteredLogs.map((log) => {
                            const meta = categoryMeta[log.category] || {
                                label: log.category,
                                icon: 'history',
                                badgeClass: 'bg-ink-100 text-ink-700',
                            };
                            const isRejected = log.action.includes('rejected') || log.action.includes('closed');
                            const isApproved = log.action.includes('approved');

                            return (
                                <div
                                    key={log.id}
                                    className="bg-surface rounded-2xl border border-ink-300 p-5 shadow-2xs flex items-start gap-4"
                                >
                                    <div
                                        className={`h-11 w-11 rounded-xl flex items-center justify-center shrink-0 ${
                                            isRejected
                                                ? 'bg-red-100 text-red-700'
                                                : isApproved
                                                  ? 'bg-emerald-100 text-emerald-700'
                                                  : 'bg-chip text-primary'
                                        }`}
                                    >
                                        <span className="material-symbols-outlined text-xl">{meta.icon}</span>
                                    </div>

                                    <div className="flex-1 min-w-0">
                                        <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                                            <div className="flex flex-wrap items-center gap-2">
                                                <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold ${meta.badgeClass}`}>
                                                    {meta.label}
                                                </span>
                                                <span className="text-[11px] font-bold text-ink-500">
                                                    {log.is_self ? 'Anda' : `${log.actor_name} (${log.actor_role})`}
                                                </span>
                                            </div>
                                            <span className="text-[11px] text-ink-400 font-medium">{log.created_at || '-'}</span>
                                        </div>
                                        <h3 className="font-display font-bold text-sm text-ink-900">{log.title}</h3>
                                        {log.description && (
                                            <p className="text-xs text-ink-600 mt-1 leading-relaxed">{log.description}</p>
                                        )}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>
        </>
    );
}

ActivityLogs.layout = (page: React.ReactNode) => (
    <MerchantLayout activeNav="logs" pollOnly={['auth', 'logs']}>
        {page}
    </MerchantLayout>
);
