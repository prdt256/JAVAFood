import React, { useState } from 'react';
import { Head, router, usePage } from '@inertiajs/react';
import AdminLayout from '@/Layouts/AdminLayout';

interface Spot {
    id: number;
    name: string;
    description: string;
    address?: string | null;
    latitude?: number | null;
    longitude?: number | null;
    price?: number | null;
    opening_hours?: string | null;
    contact_phone?: string | null;
    social_links?: Record<string, string> | null;
    menu_items?: Array<{
        name?: string;
        price?: number | string;
        original_price?: number | string | null;
        badge?: string | null;
        desc?: string | null;
    }> | null;
    image_url?: string | null;
    gallery_urls?: string[] | null;
    status: string;
    is_promoted?: boolean;
    owner_id?: number | null;
    owner?: { id: number; name: string; email: string } | null;
    closed_reason?: string;
    created_at: string;
    category?: { id: number; name: string };
    submitted_by?: { id: number; name: string; email?: string };
    submitted_by_user?: { id: number; name: string; email?: string };
    tags?: { id: number; name: string }[];
    media?: { id: number; original_url: string }[];
}

interface UserItem {
    id: number;
    name: string;
    email: string;
    role: 'user' | 'merchant' | 'admin';
    subscription_tier?: string;
    subscription_plan?: string | null;
    created_at: string;
}

interface MerchantOption {
    id: number;
    name: string;
    email: string;
    role: string;
}

interface SupportThread {
    user_id: number;
    user_name: string;
    user_email: string;
    user_role: string;
    subscription_tier?: string;
    awaiting_reply: boolean;
    last_message: string;
    last_at: string;
    messages: {
        id: number;
        sender_type: 'user' | 'cs';
        topic?: string;
        message: string;
        created_at: string;
    }[];
}

interface ReviewData {
    id: number;
    rating: number;
    comment: string;
    created_at: string;
    user: { id: number; name: string };
    culinary_spot?: { id: number; name: string };
}

interface Category {
    id: number;
    name: string;
}

interface Tag {
    id: number;
    name: string;
}

interface TransactionItem {
    id: number;
    order_id: string;
    type: 'spot_promotion' | 'membership' | string;
    package_key?: string | null;
    package_name: string;
    duration_months?: number | null;
    is_extension?: boolean;
    status: 'pending' | 'paid' | 'rejected' | 'failed' | string;
    amount: number;
    payment_method: string;
    sender_note?: string | null;
    admin_note?: string | null;
    created_at?: string | null;
    paid_at?: string | null;
    rejected_at?: string | null;
    user?: {
        id: number;
        name: string;
        email: string;
        role: string;
    } | null;
    spot?: {
        id: number;
        name: string;
    } | null;
    approver_name?: string | null;
}

interface ActivityLogItem {
    id: number;
    actor_name: string;
    actor_role: string;
    category: string;
    action: string;
    title: string;
    description?: string | null;
    created_at?: string | null;
}

interface Props {
    stats: {
        totalUsers: number;
        totalSpots: number;
        totalReviews: number;
        pendingSubmissions: number;
        pendingTransactions?: number;
        openSupportThreads?: number;
    };
    pendingSpots: Spot[];
    recentReviews: ReviewData[];
    allSpots: Spot[];
    categories: Category[];
    tags: Tag[];
    closureReports: Spot[];
    users?: UserItem[];
    merchants?: MerchantOption[];
    transactions?: TransactionItem[];
    supportThreads?: SupportThread[];
    activityLogs?: ActivityLogItem[];
    tab: string;
}

const statusLabel: Record<string, string> = {
    approved: 'Disetujui',
    pending: 'Menunggu',
    pending_close: 'Menunggu',
    closed: 'Tutup',
    rejected: 'Ditolak',
};

const statusColors: Record<string, { bg: string; color: string }> = {
    approved: { bg: 'rgba(125,138,62,.18)', color: '#8fae52' },
    pending: { bg: 'rgba(224,138,62,.18)', color: 'var(--color-admin-accent)' },
    pending_close: { bg: 'rgba(224,138,62,.18)', color: 'var(--color-admin-accent)' },
    closed: { bg: 'rgba(217,100,90,.18)', color: '#ff8a68' },
    rejected: { bg: 'rgba(217,100,90,.18)', color: '#ff8a68' },
};

export default function Dashboard() {
    const pageProps = usePage<any>().props;
    const {
        stats,
        pendingSpots,
        recentReviews,
        allSpots,
        categories,
        tags,
        closureReports,
        users = [],
        merchants = [],
        transactions = [],
        supportThreads = [],
        activityLogs = [],
        tab,
        auth,
        flash,
    } = pageProps as Props & { auth?: { user?: { id: number } }; flash?: { success?: string } };

    const activeTab = tab || 'overview';

    const [userSearch, setUserSearch] = useState('');
    const [txFilterStatus, setTxFilterStatus] = useState<string>('all');
    const [txSearch, setTxSearch] = useState('');
    const [logRoleFilter, setLogRoleFilter] = useState<string>('all');
    const [logSearch, setLogSearch] = useState('');
    const [detailSpot, setDetailSpot] = useState<Spot | null>(null);
    const [rejectingTxId, setRejectingTxId] = useState<number | null>(null);
    const [rejectReason, setRejectReason] = useState('');
    const [selectedThreadUserId, setSelectedThreadUserId] = useState<number | null>(
        supportThreads.length > 0 ? supportThreads[0].user_id : null
    );
    const [csReplyText, setCsReplyText] = useState('');
    const [spotFilterQuery, setSpotFilterQuery] = useState('');
    const [closeReason, setCloseReason] = useState('');
    const [closingSpotId, setClosingSpotId] = useState<number | null>(null);
    const [managingPhotosSpotId, setManagingPhotosSpotId] = useState<number | null>(null);
    const [uploadingPhotoId, setUploadingPhotoId] = useState<number | null>(null);
    const [deletingMediaId, setDeletingMediaId] = useState<number | null>(null);
    const [photoError, setPhotoError] = useState<string | null>(null);
    const photoInputRefs = React.useRef<Record<number, HTMLInputElement | null>>({});
    const MAX_SPOT_PHOTOS = 5;

    const handleAddSpotPhotos = (spotId: number, e: React.ChangeEvent<HTMLInputElement>) => {
        const files = Array.from(e.target.files || []);
        if (files.length === 0) return;
        setPhotoError(null);
        setUploadingPhotoId(spotId);
        router.post(`/admin/spots/${spotId}/photos`, { photos: files }, {
            forceFormData: true,
            preserveScroll: true,
            onError: (errors) => setPhotoError(errors.photos || 'Gagal mengunggah foto.'),
            onFinish: () => setUploadingPhotoId(null),
        });
        e.target.value = '';
    };

    const handleDeleteSpotPhoto = (spotId: number, mediaId: number) => {
        setDeletingMediaId(mediaId);
        router.delete(`/admin/spots/${spotId}/photos/${mediaId}`, {
            preserveScroll: true,
            onFinish: () => setDeletingMediaId(null),
        });
    };

    // Categories & Tags local states
    const [newCategoryName, setNewCategoryName] = useState('');
    const [newTagName, setNewTagName] = useState('');
    const [editingCategoryId, setEditingCategoryId] = useState<number | null>(null);
    const [editingCategoryName, setEditingCategoryName] = useState('');

    const statCards = [
        { label: 'Pengguna & Mitra', value: stats.totalUsers, icon: 'group' },
        { label: 'Tempat Aktif', value: stats.totalSpots, icon: 'restaurant' },
        { label: 'Pembayaran Menunggu', value: stats.pendingTransactions ?? 0, icon: 'payments', hot: (stats.pendingTransactions ?? 0) > 0 },
        { label: 'Menunggu Review', value: stats.pendingSubmissions, icon: 'pending', hot: stats.pendingSubmissions > 0 },
        { label: 'Chat CS Masuk', value: stats.openSupportThreads ?? 0, icon: 'support_agent', hot: (stats.openSupportThreads ?? 0) > 0 },
    ];

    const cardStyle: React.CSSProperties = {
        background: 'var(--color-admin-surface)',
        border: '1px solid var(--color-admin-line)',
        borderRadius: 18,
        padding: 20,
    };

    const btnStyle = (variant: 'approve' | 'reject' | 'neutral' | 'accent' = 'neutral'): React.CSSProperties => {
        const variants = {
            approve: { background: '#2f8f57', color: '#fff', border: 'none' },
            reject: { background: 'transparent', color: '#ff8a68', border: '1.5px solid rgba(217,100,90,.5)' },
            neutral: { background: 'transparent', color: 'var(--color-admin-ink)', border: '1.5px solid var(--color-admin-line)' },
            accent: { background: 'var(--color-admin-accent)', color: '#fff', border: 'none' },
        } as const;
        return {
            display: 'inline-flex',
            alignItems: 'center',
            gap: 6,
            padding: '8px 14px',
            fontSize: 12,
            fontWeight: 700,
            borderRadius: 10,
            cursor: 'pointer',
            transition: 'opacity 0.2s',
            fontFamily: 'var(--font-sans)',
            ...variants[variant],
        };
    };

    const iconBtnStyle: React.CSSProperties = {
        width: 34,
        height: 34,
        borderRadius: 10,
        background: 'transparent',
        border: '1.5px solid var(--color-admin-line)',
        color: 'var(--color-admin-ink)',
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        cursor: 'pointer',
    };

    const inputStyle: React.CSSProperties = {
        padding: '8px 12px',
        fontSize: 13,
        borderRadius: 10,
        border: '1px solid var(--color-admin-line)',
        background: 'var(--color-admin-bg)',
        color: 'var(--color-admin-ink)',
        outline: 'none',
        fontFamily: 'var(--font-sans)',
    };

    const handleAddCategory = (e: React.FormEvent) => {
        e.preventDefault();
        if (!newCategoryName.trim()) return;
        router.post('/admin/categories', { name: newCategoryName }, {
            onSuccess: () => setNewCategoryName(''),
        });
    };

    const handleUpdateCategory = (id: number) => {
        if (!editingCategoryName.trim()) return;
        router.put(`/admin/categories/${id}`, { name: editingCategoryName }, {
            onSuccess: () => {
                setEditingCategoryId(null);
                setEditingCategoryName('');
            },
        });
    };

    const handleAddTag = (e: React.FormEvent) => {
        e.preventDefault();
        if (!newTagName.trim()) return;
        router.post('/admin/tags', { name: newTagName }, {
            onSuccess: () => setNewTagName(''),
        });
    };

    const tabDefs = [
        { key: 'overview', label: 'Ringkasan', icon: 'space_dashboard' },
        { key: 'transactions', label: 'Verifikasi Pembayaran', icon: 'payments', count: stats.pendingTransactions ?? 0 },
        { key: 'pending', label: 'Menunggu', icon: 'pending_actions', count: pendingSpots.length },
        { key: 'spots', label: 'Semua Tempat & Owner', icon: 'restaurant' },
        { key: 'users', label: 'Kelola Role & User', icon: 'manage_accounts', count: users.length },
        { key: 'support', label: 'Kotak Masuk CS', icon: 'support_agent', count: stats.openSupportThreads ?? 0 },
        { key: 'reviews', label: 'Moderasi Ulasan', icon: 'reviews' },
        { key: 'categories-tags', label: 'Kategori & Tag', icon: 'sell' },
        { key: 'closures', label: 'Laporan Penutupan', icon: 'report', count: closureReports.length },
        { key: 'logs', label: 'Log Aktivitas', icon: 'history', count: activityLogs.length },
    ];

    const handleSendSupportReply = (e: React.FormEvent, userId: number) => {
        e.preventDefault();
        if (!csReplyText.trim()) return;
        router.post(
            `/admin/support/${userId}/reply`,
            { message: csReplyText },
            {
                preserveScroll: true,
                onSuccess: () => setCsReplyText(''),
            }
        );
    };

    const filteredAdminSpots = spotFilterQuery.trim()
        ? allSpots.filter((s) => s.name.toLowerCase().includes(spotFilterQuery.toLowerCase()))
        : allSpots;

    const filteredUsers = userSearch.trim()
        ? users.filter(
              (u) =>
                  u.name.toLowerCase().includes(userSearch.toLowerCase()) ||
                  u.email.toLowerCase().includes(userSearch.toLowerCase())
          )
        : users;

    const activeThread =
        supportThreads.find((t) => t.user_id === selectedThreadUserId) || supportThreads[0] || null;

    return (
        <AdminLayout
            title={tabDefs.find(t => t.key === activeTab)?.label || 'Dashboard'}
            pollOnly={['auth', 'stats', 'pendingSpots', 'transactions', 'supportThreads', 'closureReports', 'activityLogs', 'recentReviews']}
        >
            <Head title="Admin Dashboard" />

            <h1 className="hidden md:block" style={{ fontFamily: 'var(--font-admin-display)', fontSize: 22, fontWeight: 700, marginBottom: 2 }}>
                {tabDefs.find(t => t.key === activeTab)?.label || 'Dashboard'}
            </h1>
            <p className="hidden md:block" style={{ fontSize: 12.5, color: 'var(--color-admin-mut)', marginBottom: 24 }}>
                Pusat kendali penuh Kurator &amp; Admin JAVAFood (Moderasi, Role Pengguna, Kepemilikan Toko, &amp; Kotak Masuk CS)
            </p>

            {flash?.success && (
                <div style={{
                    marginBottom: 16,
                    padding: '11px 16px',
                    borderRadius: 12,
                    background: 'rgba(47,143,87,.18)',
                    border: '1px solid rgba(47,143,87,.45)',
                    color: '#8ff0b4',
                    fontSize: 12.5,
                    fontWeight: 700,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                }}>
                    <span className="material-symbols-outlined" style={{ fontSize: 18 }}>check_circle</span>
                    <span>{flash.success}</span>
                </div>
            )}

            {/* Stat Cards */}
            <div className="grid grid-cols-2 md:grid-cols-5 gap-3 md:gap-4 mb-6">
                {statCards.map((stat) => (
                    <div
                        key={stat.label}
                        style={{
                            ...cardStyle,
                            ...(stat.hot ? { borderColor: 'rgba(224,138,62,.5)', background: 'rgba(224,138,62,.08)' } : {}),
                        }}
                    >
                        <div style={{ display: 'flex', alignItems: 'center', gap: 7, fontSize: 11, fontWeight: 600, color: 'var(--color-admin-mut)' }}>
                            <span className="material-symbols-outlined" style={{ fontSize: 16 }}>{stat.icon}</span>
                            {stat.label}
                        </div>
                        <p style={{ fontFamily: 'var(--font-admin-display)', fontSize: 23, fontWeight: 700, marginTop: 11 }}>{stat.value}</p>
                    </div>
                ))}
            </div>

            {/* Tab Content */}
            {activeTab === 'overview' && (
                <div style={cardStyle}>
                    <h2 style={{ fontFamily: 'var(--font-admin-display)', fontSize: 16, fontWeight: 700, marginBottom: 16 }}>Panduan Cepat</h2>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 16, color: 'var(--color-admin-mut)', fontSize: 13, lineHeight: 1.6 }}>
                        {[
                            { icon: 'payments', title: 'Verifikasi semua transaksi pembayaran (Membership & Promosi Toko)', desc: `${stats.pendingTransactions ?? 0} pengajuan pembayaran menunggu persetujuan Anda di tab Verifikasi Pembayaran.` },
                            { icon: 'pending_actions', title: 'Tinjau tempat yang diajukan pengguna', desc: `${pendingSpots.length} tempat menunggu di tab Menunggu — makin cepat ditinjau, makin cepat tampil ke publik.` },
                            { icon: 'reviews', title: 'Moderasi ulasan yang dilaporkan', desc: 'Hapus ulasan yang melanggar pedoman komunitas di tab Moderasi Ulasan.' },
                            { icon: 'sell', title: 'Rapikan kategori & tag', desc: 'Gabungkan kategori duplikat atau tambah tag baru supaya pencarian tetap relevan.' },
                            { icon: 'report', title: 'Konfirmasi laporan tempat tutup', desc: `${closureReports.length} laporan menunggu — cek dulu sebelum status tempat berubah jadi Tutup.` },
                        ].map((g) => (
                            <div key={g.title} style={{ display: 'flex', gap: 12 }}>
                                <span className="material-symbols-outlined" style={{ fontSize: 20, color: 'var(--color-admin-accent)', flexShrink: 0 }}>{g.icon}</span>
                                <div>
                                    <b style={{ display: 'block', color: 'var(--color-admin-ink)', fontSize: 13.5 }}>{g.title}</b>
                                    <p style={{ marginTop: 3 }}>{g.desc}</p>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {activeTab === 'transactions' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                    {/* Filter & Search Bar */}
                    <div style={{ ...cardStyle, padding: 14, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
                        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                            {[
                                { id: 'all', label: `Semua (${transactions.length})` },
                                { id: 'pending', label: `Menunggu Approval (${transactions.filter((t) => t.status === 'pending').length})` },
                                { id: 'paid', label: `Disetujui / Lunas (${transactions.filter((t) => t.status === 'paid').length})` },
                                { id: 'rejected', label: `Ditolak (${transactions.filter((t) => t.status === 'rejected' || t.status === 'failed').length})` },
                            ].map((f) => (
                                <button
                                    key={f.id}
                                    type="button"
                                    onClick={() => setTxFilterStatus(f.id)}
                                    style={{
                                        ...btnStyle(txFilterStatus === f.id ? 'accent' : 'neutral'),
                                        padding: '6px 12px',
                                        fontSize: 11.5,
                                    }}
                                >
                                    {f.label}
                                </button>
                            ))}
                        </div>

                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flex: '1 1 240px', maxWidth: 340 }}>
                            <span className="material-symbols-outlined" style={{ fontSize: 17, color: 'var(--color-admin-mut)' }}>search</span>
                            <input
                                type="text"
                                placeholder="Cari Order ID, nama user, warung, atau catatan..."
                                value={txSearch}
                                onChange={(e) => setTxSearch(e.target.value)}
                                style={{ ...inputStyle, width: '100%' }}
                            />
                        </div>
                    </div>

                    {(() => {
                        const q = txSearch.trim().toLowerCase();
                        const visibleTx = transactions.filter((t) => {
                            if (txFilterStatus === 'pending' && t.status !== 'pending') return false;
                            if (txFilterStatus === 'paid' && t.status !== 'paid') return false;
                            if (txFilterStatus === 'rejected' && t.status !== 'rejected' && t.status !== 'failed') return false;
                            if (!q) return true;
                            const hay = `${t.order_id} ${t.package_name} ${t.user?.name || ''} ${t.user?.email || ''} ${t.spot?.name || ''} ${t.sender_note || ''}`.toLowerCase();
                            return hay.includes(q);
                        });

                        if (visibleTx.length === 0) {
                            return (
                                <div style={{ ...cardStyle, textAlign: 'center', padding: 48 }}>
                                    <span className="material-symbols-outlined" style={{ fontSize: 40, color: 'var(--color-admin-mut)', display: 'block', marginBottom: 10 }}>
                                        receipt_long
                                    </span>
                                    <p style={{ color: 'var(--color-admin-mut)', fontSize: 13 }}>
                                        Tidak ada transaksi pembayaran yang sesuai filter saat ini.
                                    </p>
                                </div>
                            );
                        }

                        return visibleTx.map((tx) => {
                            const isMembership = tx.type === 'membership';
                            const isPending = tx.status === 'pending';
                            const isPaid = tx.status === 'paid';
                            const badgeStyle = isPaid
                                ? { bg: 'rgba(47,143,87,.22)', color: '#8ff0b4', text: 'Disetujui / Lunas' }
                                : isPending
                                  ? { bg: 'rgba(224,138,62,.22)', color: 'var(--color-admin-accent)', text: 'Menunggu Approval' }
                                  : { bg: 'rgba(217,100,90,.22)', color: '#ff8a68', text: 'Ditolak' };

                            return (
                                <div
                                    key={tx.id}
                                    style={{
                                        ...cardStyle,
                                        ...(isPending ? { borderColor: 'rgba(224,138,62,.45)' } : {}),
                                    }}
                                >
                                    <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                                        <div className="min-w-0 space-y-1.5">
                                            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                                                <span style={{
                                                    fontSize: 10, fontWeight: 800, textTransform: 'uppercase',
                                                    padding: '4px 8px', borderRadius: 7,
                                                    background: isMembership ? 'rgba(224,178,62,.2)' : 'rgba(125,138,62,.22)',
                                                    color: isMembership ? 'var(--color-admin-accent2)' : '#b4d66c',
                                                }}>
                                                    {isMembership ? '👑 Membership' : '🏪 Promosi Toko'}
                                                </span>

                                                <span style={{
                                                    fontSize: 10, fontWeight: 800,
                                                    padding: '4px 8px', borderRadius: 7,
                                                    background: badgeStyle.bg, color: badgeStyle.color,
                                                }}>
                                                    {badgeStyle.text}
                                                </span>

                                                <code style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--color-admin-mut)' }}>
                                                    {tx.order_id}
                                                </code>

                                                <span style={{ fontSize: 11, color: 'var(--color-admin-mut)' }}>
                                                    · {tx.created_at}
                                                </span>
                                            </div>

                                            <div style={{ display: 'flex', alignItems: 'baseline', gap: 10, flexWrap: 'wrap' }}>
                                                <h3 style={{ fontFamily: 'var(--font-admin-display)', fontSize: 15, fontWeight: 700 }}>
                                                    {tx.package_name}
                                                    {tx.spot?.name ? ` — ${tx.spot.name}` : ''}
                                                    {tx.is_extension ? ' (Perpanjangan)' : ''}
                                                </h3>
                                                <span style={{ fontFamily: 'var(--font-admin-display)', fontSize: 15, fontWeight: 800, color: 'var(--color-admin-accent)' }}>
                                                    Rp {Number(tx.amount).toLocaleString('id-ID')}
                                                </span>
                                            </div>

                                            <p style={{ fontSize: 12, color: 'var(--color-admin-mut)' }}>
                                                Pemohon: <strong style={{ color: 'var(--color-admin-ink)' }}>{tx.user?.name || 'Unknown'}</strong> ({tx.user?.email || '-'} · {tx.user?.role?.toUpperCase()})
                                                {' · '}Metode: <strong style={{ color: 'var(--color-admin-ink)' }}>{tx.payment_method}</strong>
                                            </p>

                                            {tx.sender_note && (
                                                <p style={{ fontSize: 12, color: '#f3d299', background: 'rgba(224,178,62,.1)', padding: '6px 10px', borderRadius: 8, display: 'inline-block' }}>
                                                    Catatan Pengirim: <strong>{tx.sender_note}</strong>
                                                </p>
                                            )}

                                            {tx.admin_note && (
                                                <p style={{ fontSize: 11.5, color: 'var(--color-admin-mut)', fontStyle: 'italic' }}>
                                                    Catatan Admin{tx.approver_name ? ` (${tx.approver_name})` : ''}: {tx.admin_note}
                                                </p>
                                            )}

                                            {isPaid && tx.paid_at && (
                                                <p style={{ fontSize: 11, color: '#8ff0b4' }}>
                                                    ✓ Disetujui {tx.approver_name ? `oleh ${tx.approver_name} ` : ''}pada {tx.paid_at}
                                                </p>
                                            )}
                                        </div>

                                        {/* Admin Action Controls */}
                                        {isPending && (
                                            <div className="flex flex-wrap items-center gap-2 shrink-0">
                                                {rejectingTxId === tx.id ? (
                                                    <div className="flex flex-wrap items-center gap-2">
                                                        <input
                                                            type="text"
                                                            placeholder="Alasan penolakan (opsional)..."
                                                            value={rejectReason}
                                                            onChange={(e) => setRejectReason(e.target.value)}
                                                            style={{ ...inputStyle, minWidth: 210 }}
                                                        />
                                                        <button
                                                            type="button"
                                                            onClick={() => {
                                                                router.post(
                                                                    `/admin/transactions/${tx.id}/reject`,
                                                                    { reason: rejectReason },
                                                                    {
                                                                        preserveScroll: true,
                                                                        onSuccess: () => {
                                                                            setRejectingTxId(null);
                                                                            setRejectReason('');
                                                                        },
                                                                    }
                                                                );
                                                            }}
                                                            style={btnStyle('reject')}
                                                        >
                                                            Konfirmasi Tolak
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={() => {
                                                                setRejectingTxId(null);
                                                                setRejectReason('');
                                                            }}
                                                            style={btnStyle('neutral')}
                                                        >
                                                            Batal
                                                        </button>
                                                    </div>
                                                ) : (
                                                    <>
                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                router.post(
                                                                    `/admin/transactions/${tx.id}/approve`,
                                                                    {},
                                                                    { preserveScroll: true }
                                                                )
                                                            }
                                                            style={btnStyle('approve')}
                                                        >
                                                            <span className="material-symbols-outlined" style={{ fontSize: 15 }}>verified</span>
                                                            Setujui &amp; Aktifkan
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={() => {
                                                                setRejectingTxId(tx.id);
                                                                setRejectReason('');
                                                            }}
                                                            style={btnStyle('reject')}
                                                        >
                                                            <span className="material-symbols-outlined" style={{ fontSize: 15 }}>close</span>
                                                            Tolak
                                                        </button>
                                                    </>
                                                )}
                                            </div>
                                        )}
                                    </div>
                                </div>
                            );
                        });
                    })()}
                </div>
            )}

            {activeTab === 'pending' && (
                <div>
                    {pendingSpots.length === 0 ? (
                        <div style={{ ...cardStyle, textAlign: 'center', padding: 48 }}>
                            <span className="material-symbols-outlined" style={{ fontSize: 40, color: 'var(--color-admin-mut)', display: 'block', marginBottom: 10 }}>task_alt</span>
                            <p style={{ color: 'var(--color-admin-mut)', fontSize: 13 }}>Tidak ada submission yang menunggu persetujuan.</p>
                        </div>
                    ) : (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                            {pendingSpots.map((spot) => (
                                <div key={spot.id} className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4" style={cardStyle}>
                                    <div className="min-w-0">
                                        <h3 style={{ fontFamily: 'var(--font-admin-display)', fontSize: 14.5, fontWeight: 700, marginBottom: 4 }}>{spot.name}</h3>
                                        <p style={{ fontSize: 11.5, color: 'var(--color-admin-mut)' }}>
                                            {spot.category?.name} · Disubmit {new Date(spot.created_at).toLocaleDateString('id-ID')}
                                        </p>
                                        <p style={{ fontSize: 12.5, color: 'var(--color-admin-mut)', marginTop: 6, maxWidth: 480 }}>
                                            {spot.description?.substring(0, 120)}...
                                        </p>
                                        {spot.tags && spot.tags.length > 0 && (
                                            <div style={{ display: 'flex', gap: 6, marginTop: 9, flexWrap: 'wrap' }}>
                                                {spot.tags.map(tag => (
                                                    <span key={tag.id} style={{
                                                        fontSize: 9.5, fontWeight: 600, padding: '5px 8px', borderRadius: 8,
                                                        background: 'var(--color-admin-chip)', color: 'var(--color-admin-chip-ink)',
                                                    }}>{tag.name}</span>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                    <div className="flex flex-wrap" style={{ gap: 8 }}>
                                        <button type="button" onClick={() => setDetailSpot(spot)} style={btnStyle('neutral')}>
                                            <span className="material-symbols-outlined" style={{ fontSize: 15 }}>visibility</span>
                                            Detail
                                        </button>
                                        <button onClick={() => router.post(`/admin/spots/${spot.id}/approve`)} style={btnStyle('approve')}>
                                            <span className="material-symbols-outlined" style={{ fontSize: 15 }}>check</span>
                                            Setujui
                                        </button>
                                        <button onClick={() => router.post(`/admin/spots/${spot.id}/reject`)} style={btnStyle('reject')}>
                                            <span className="material-symbols-outlined" style={{ fontSize: 15 }}>close</span>
                                            Tolak
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            )}

            {activeTab === 'reviews' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    {recentReviews.map((review) => (
                        <div key={review.id} className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3" style={cardStyle}>
                            <div className="min-w-0">
                                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4, flexWrap: 'wrap' }}>
                                    <span style={{ fontWeight: 700, fontSize: 13.5 }}>{review.user.name}</span>
                                    <span style={{ display: 'flex', color: 'var(--color-admin-accent)' }}>
                                        {[...Array(5)].map((_, i) => (
                                            <span key={i} className="material-symbols-outlined" style={{ fontSize: 14, opacity: i < review.rating ? 1 : 0.25 }}>star</span>
                                        ))}
                                    </span>
                                    <span style={{ fontSize: 11.5, color: 'var(--color-admin-mut)' }}>
                                        → {review.culinary_spot?.name || 'Unknown'}
                                    </span>
                                </div>
                                <p style={{ fontSize: 12.5, color: 'var(--color-admin-mut)' }}>{review.comment}</p>
                                <p style={{ fontSize: 10.5, color: 'var(--color-admin-mut)', opacity: 0.7, marginTop: 5 }}>
                                    {new Date(review.created_at).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}
                                </p>
                            </div>
                            <button
                                onClick={() => {
                                    if (confirm('Yakin ingin menghapus review ini?')) {
                                        router.delete(`/admin/reviews/${review.id}`);
                                    }
                                }}
                                style={btnStyle('reject')}
                            >
                                <span className="material-symbols-outlined" style={{ fontSize: 15 }}>delete</span>
                                Hapus
                            </button>
                        </div>
                    ))}
                </div>
            )}

            {activeTab === 'spots' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    <div style={{ ...cardStyle, padding: 14, display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                        <span className="material-symbols-outlined" style={{ fontSize: 18, color: 'var(--color-admin-mut)' }}>search</span>
                        <input
                            type="text"
                            placeholder="Cari nama warung untuk atur Pilihan Jawa, foto, atau pemilik merchant..."
                            value={spotFilterQuery}
                            onChange={(e) => setSpotFilterQuery(e.target.value)}
                            style={{ ...inputStyle, flex: 1, minWidth: 220 }}
                        />
                        <span style={{ fontSize: 12, color: 'var(--color-admin-mut)' }}>
                            Menampilkan {filteredAdminSpots.length} dari {allSpots.length} tempat
                        </span>
                    </div>

                    {filteredAdminSpots.map((spot) => {
                        const sc = statusColors[spot.status] || statusColors.rejected;
                        const photoCount = spot.media?.length || 0;
                        const slotsLeft = MAX_SPOT_PHOTOS - photoCount;
                        return (
                            <div key={spot.id} style={cardStyle}>
                                <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
                                    <div style={{ display: 'flex', alignItems: 'center', gap: 14, minWidth: 0 }}>
                                        <div style={{
                                            width: 52, height: 52, borderRadius: 12, flexShrink: 0, overflow: 'hidden',
                                            background: 'var(--color-admin-chip)', display: 'flex', alignItems: 'center', justifyContent: 'center',
                                        }}>
                                            {spot.media && spot.media.length > 0 ? (
                                                <img src={spot.media[0].original_url} alt={spot.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                                            ) : (
                                                <span className="material-symbols-outlined" style={{ color: 'var(--color-admin-chip-ink)', fontSize: 22 }}>restaurant</span>
                                            )}
                                        </div>
                                        <div className="min-w-0">
                                            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                                                <h3 style={{ fontFamily: 'var(--font-admin-display)', fontSize: 14, fontWeight: 700 }}>{spot.name}</h3>
                                                <span style={{
                                                    fontSize: 9.5, padding: '4px 8px', borderRadius: 8, fontWeight: 700,
                                                    background: sc.bg, color: sc.color,
                                                }}>
                                                    {statusLabel[spot.status] || spot.status}
                                                </span>
                                                {spot.is_promoted && (
                                                    <span style={{
                                                        fontSize: 9.5, padding: '4px 8px', borderRadius: 8, fontWeight: 800,
                                                        background: 'rgba(224,178,62,.2)', color: 'var(--color-admin-accent2)',
                                                    }}>
                                                        ★ Pilihan Jawa
                                                    </span>
                                                )}
                                            </div>
                                            <p style={{ fontSize: 11.5, color: 'var(--color-admin-mut)', marginTop: 5 }}>
                                                {spot.category?.name}
                                                {spot.owner ? ` · Pemilik: ${spot.owner.name}` : ' · Belum ditautkan ke Merchant'}
                                                {spot.closed_reason && <span style={{ color: '#ff8a68' }}> — {spot.closed_reason}</span>}
                                            </p>
                                        </div>
                                    </div>
                                    <div className="flex flex-wrap" style={{ gap: 8, alignItems: 'center' }}>
                                        {closingSpotId === spot.id ? (
                                            <div className="flex flex-wrap" style={{ gap: 6, alignItems: 'center' }}>
                                                <input
                                                    type="text"
                                                    placeholder="Alasan tutup..."
                                                    value={closeReason}
                                                    onChange={(e) => setCloseReason(e.target.value)}
                                                    style={{ ...inputStyle, width: '100%', maxWidth: 220 }}
                                                />
                                                <button
                                                    onClick={() => {
                                                        router.post(`/admin/spots/${spot.id}/close`, { reason: closeReason });
                                                        setClosingSpotId(null);
                                                        setCloseReason('');
                                                    }}
                                                    style={btnStyle('reject')}
                                                >
                                                    Konfirmasi
                                                </button>
                                                <button onClick={() => setClosingSpotId(null)} style={btnStyle('neutral')}>Batal</button>
                                            </div>
                                        ) : (
                                            <>
                                                <select
                                                    aria-label="Pilih pemilik warung"
                                                    value={spot.owner_id ?? ''}
                                                    onChange={(e) =>
                                                        router.put(
                                                            `/admin/spots/${spot.id}/assign-owner`,
                                                            { owner_id: e.target.value ? Number(e.target.value) : null },
                                                            { preserveScroll: true }
                                                        )
                                                    }
                                                    style={{ ...inputStyle, fontSize: 11.5, padding: '7px 10px', maxWidth: 185 }}
                                                >
                                                    <option value="">-- Tanpa Merchant --</option>
                                                    {merchants.map((m) => (
                                                        <option key={m.id} value={m.id}>
                                                            {m.name} ({m.role})
                                                        </option>
                                                    ))}
                                                </select>

                                                <button
                                                    onClick={() => router.post(`/admin/spots/${spot.id}/toggle-promote`, {}, { preserveScroll: true })}
                                                    style={btnStyle(spot.is_promoted ? 'accent' : 'neutral')}
                                                    title="Jadikan atau lepas status ★ Pilihan Jawa di Beranda"
                                                >
                                                    <span className="material-symbols-outlined" style={{ fontSize: 15 }}>workspace_premium</span>
                                                    {spot.is_promoted ? '★ Pilihan Jawa' : 'Angkat Pilihan'}
                                                </button>

                                                <a href={`/spot/${spot.id}`} target="_blank" rel="noreferrer" style={iconBtnStyle} title="Lihat">
                                                    <span className="material-symbols-outlined" style={{ fontSize: 17 }}>visibility</span>
                                                </a>
                                                <button
                                                    onClick={() => {
                                                        setPhotoError(null);
                                                        setManagingPhotosSpotId(managingPhotosSpotId === spot.id ? null : spot.id);
                                                    }}
                                                    style={btnStyle(managingPhotosSpotId === spot.id ? 'accent' : 'neutral')}
                                                >
                                                    <span className="material-symbols-outlined" style={{ fontSize: 15 }}>photo_library</span>
                                                    Foto ({photoCount}/{MAX_SPOT_PHOTOS})
                                                </button>
                                                {spot.status !== 'closed' && (
                                                    <button onClick={() => setClosingSpotId(spot.id)} style={btnStyle('reject')}>
                                                        <span className="material-symbols-outlined" style={{ fontSize: 15 }}>storefront</span>
                                                        Tutup
                                                    </button>
                                                )}
                                            </>
                                        )}
                                    </div>
                                </div>

                                {/* Photo management panel */}
                                {managingPhotosSpotId === spot.id && (
                                    <div style={{ marginTop: 16, paddingTop: 16, borderTop: '1px solid var(--color-admin-line)' }}>
                                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
                                            {spot.media?.map((m) => (
                                                <div key={m.id} style={{ position: 'relative', width: 76, height: 76, borderRadius: 10, overflow: 'hidden', flexShrink: 0 }}>
                                                    <img src={m.original_url} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                                                    <button
                                                        onClick={() => handleDeleteSpotPhoto(spot.id, m.id)}
                                                        disabled={deletingMediaId === m.id}
                                                        title="Hapus foto"
                                                        style={{
                                                            position: 'absolute', top: 4, right: 4, width: 20, height: 20, borderRadius: '50%',
                                                            background: 'rgba(23,27,33,.85)', color: '#fff', border: 'none', cursor: 'pointer',
                                                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                                                        }}
                                                    >
                                                        <span className="material-symbols-outlined" style={{ fontSize: 13 }}>
                                                            {deletingMediaId === m.id ? 'hourglass_empty' : 'close'}
                                                        </span>
                                                    </button>
                                                </div>
                                            ))}

                                            {slotsLeft > 0 && (
                                                <button
                                                    onClick={() => photoInputRefs.current[spot.id]?.click()}
                                                    disabled={uploadingPhotoId === spot.id}
                                                    style={{
                                                        width: 76, height: 76, borderRadius: 10, flexShrink: 0, cursor: 'pointer',
                                                        border: '1.5px dashed var(--color-admin-line)', background: 'transparent',
                                                        color: 'var(--color-admin-mut)', display: 'flex', flexDirection: 'column',
                                                        alignItems: 'center', justifyContent: 'center', gap: 4,
                                                    }}
                                                >
                                                    <span className="material-symbols-outlined" style={{ fontSize: 20 }}>
                                                        {uploadingPhotoId === spot.id ? 'hourglass_empty' : 'add_a_photo'}
                                                    </span>
                                                    <span style={{ fontSize: 9.5, fontWeight: 700 }}>Tambah</span>
                                                </button>
                                            )}
                                        </div>
                                        <input
                                            ref={(el) => { photoInputRefs.current[spot.id] = el; }}
                                            type="file"
                                            accept="image/*"
                                            multiple
                                            style={{ display: 'none' }}
                                            onChange={(e) => handleAddSpotPhotos(spot.id, e)}
                                        />
                                        <p style={{ fontSize: 11, color: 'var(--color-admin-mut)', marginTop: 10 }}>
                                            Maksimal {MAX_SPOT_PHOTOS} foto per tempat. {slotsLeft > 0 ? `Sisa ${slotsLeft} slot.` : 'Slot penuh — hapus salah satu untuk menambah.'}
                                        </p>
                                        {photoError && (
                                            <p style={{ fontSize: 11, color: '#ff8a68', marginTop: 4 }}>{photoError}</p>
                                        )}
                                    </div>
                                )}
                            </div>
                        );
                    })}
                </div>
            )}

            {activeTab === 'categories-tags' && (
                <div className="grid grid-cols-1 sm:grid-cols-2" style={{ gap: 16 }}>
                    {/* Categories Panel */}
                    <div style={cardStyle}>
                        <h2 style={{ fontFamily: 'var(--font-admin-display)', fontSize: 15, fontWeight: 700, marginBottom: 16 }}>Kategori</h2>
                        <form onSubmit={handleAddCategory} style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
                            <input
                                type="text"
                                placeholder="Nama kategori baru..."
                                value={newCategoryName}
                                onChange={(e) => setNewCategoryName(e.target.value)}
                                style={{ ...inputStyle, flex: 1 }}
                            />
                            <button type="submit" style={btnStyle('accent')}>
                                <span className="material-symbols-outlined" style={{ fontSize: 15 }}>add</span>
                                Tambah
                            </button>
                        </form>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                            {categories.map((category) => (
                                <div key={category.id} className="flex items-center justify-between gap-3" style={{ padding: '10px 14px', borderRadius: 10, background: 'var(--color-admin-bg)', border: '1px solid var(--color-admin-line)' }}>
                                    {editingCategoryId === category.id ? (
                                        <div style={{ display: 'flex', gap: 6, flex: 1 }}>
                                            <input
                                                type="text"
                                                value={editingCategoryName}
                                                onChange={(e) => setEditingCategoryName(e.target.value)}
                                                style={{ ...inputStyle, flex: 1 }}
                                            />
                                            <button onClick={() => handleUpdateCategory(category.id)} style={btnStyle('approve')}>Simpan</button>
                                            <button onClick={() => setEditingCategoryId(null)} style={btnStyle('neutral')}>Batal</button>
                                        </div>
                                    ) : (
                                        <>
                                            <span className="truncate" style={{ fontSize: 13, fontWeight: 600, minWidth: 0 }}>{category.name}</span>
                                            <div style={{ display: 'flex', gap: 6, flexShrink: 0 }}>
                                                <button
                                                    onClick={() => {
                                                        setEditingCategoryId(category.id);
                                                        setEditingCategoryName(category.name);
                                                    }}
                                                    style={iconBtnStyle}
                                                >
                                                    <span className="material-symbols-outlined" style={{ fontSize: 16 }}>edit</span>
                                                </button>
                                                <button
                                                    onClick={() => {
                                                        if (confirm(`Yakin ingin menghapus kategori "${category.name}"?`)) {
                                                            router.delete(`/admin/categories/${category.id}`);
                                                        }
                                                    }}
                                                    style={iconBtnStyle}
                                                >
                                                    <span className="material-symbols-outlined" style={{ fontSize: 16 }}>delete</span>
                                                </button>
                                            </div>
                                        </>
                                    )}
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Tags Panel */}
                    <div style={cardStyle}>
                        <h2 style={{ fontFamily: 'var(--font-admin-display)', fontSize: 15, fontWeight: 700, marginBottom: 16 }}>Tag</h2>
                        <form onSubmit={handleAddTag} style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
                            <input
                                type="text"
                                placeholder="Nama tag baru..."
                                value={newTagName}
                                onChange={(e) => setNewTagName(e.target.value)}
                                style={{ ...inputStyle, flex: 1 }}
                            />
                            <button type="submit" style={btnStyle('accent')}>
                                <span className="material-symbols-outlined" style={{ fontSize: 15 }}>add</span>
                                Tambah
                            </button>
                        </form>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                            {tags.map((tag) => (
                                <div key={tag.id} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '6px 6px 6px 12px', borderRadius: 20, background: 'var(--color-admin-bg)', border: '1px solid var(--color-admin-line)' }}>
                                    <span style={{ fontSize: 12.5, fontWeight: 600 }}>{tag.name}</span>
                                    <button
                                        onClick={() => {
                                            if (confirm(`Yakin ingin menghapus tag "${tag.name}"?`)) {
                                                router.delete(`/admin/tags/${tag.id}`);
                                            }
                                        }}
                                        style={{ background: 'transparent', border: 'none', color: '#ff8a68', cursor: 'pointer', padding: 2, display: 'flex' }}
                                    >
                                        <span className="material-symbols-outlined" style={{ fontSize: 15 }}>close</span>
                                    </button>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            )}

            {activeTab === 'closures' && (
                <div>
                    {closureReports.length === 0 ? (
                        <div style={{ ...cardStyle, textAlign: 'center', padding: 48 }}>
                            <span className="material-symbols-outlined" style={{ fontSize: 40, color: 'var(--color-admin-mut)', display: 'block', marginBottom: 10 }}>task_alt</span>
                            <p style={{ color: 'var(--color-admin-mut)', fontSize: 13 }}>Tidak ada laporan penutupan yang menunggu tindakan.</p>
                        </div>
                    ) : (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                            {closureReports.map((spot) => (
                                <div key={spot.id} className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4" style={cardStyle}>
                                    <div className="min-w-0">
                                        <h3 style={{ fontFamily: 'var(--font-admin-display)', fontSize: 14.5, fontWeight: 700, marginBottom: 4 }}>{spot.name}</h3>
                                        <p style={{ fontSize: 11.5, color: 'var(--color-admin-mut)' }}>
                                            {spot.category?.name} · Dilaporkan oleh {spot.submitted_by?.name || spot.submitted_by_user?.name || 'Kontributor'}
                                        </p>
                                        <p style={{ fontSize: 12.5, color: 'var(--color-admin-ink)', fontStyle: 'italic', marginTop: 6, maxWidth: 480 }}>
                                            "{spot.closed_reason}"
                                        </p>
                                    </div>
                                    <div className="flex flex-wrap" style={{ gap: 8 }}>
                                        <button onClick={() => router.post(`/admin/spots/${spot.id}/close`, { reason: spot.closed_reason })} style={btnStyle('approve')}>
                                            <span className="material-symbols-outlined" style={{ fontSize: 15 }}>check</span>
                                            Konfirmasi Tutup
                                        </button>
                                        <button onClick={() => router.post(`/admin/spots/${spot.id}/approve`)} style={btnStyle('reject')}>
                                            <span className="material-symbols-outlined" style={{ fontSize: 15 }}>close</span>
                                            Tolak Laporan
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            )}

            {activeTab === 'users' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    <div style={{ ...cardStyle, padding: 14, display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                        <span className="material-symbols-outlined" style={{ fontSize: 18, color: 'var(--color-admin-mut)' }}>manage_accounts</span>
                        <input
                            type="text"
                            placeholder="Cari nama atau email pengguna untuk mengatur role (user / merchant / admin)..."
                            value={userSearch}
                            onChange={(e) => setUserSearch(e.target.value)}
                            style={{ ...inputStyle, flex: 1, minWidth: 220 }}
                        />
                    </div>

                    {filteredUsers.map((u) => {
                        const isSelf = auth?.user?.id === u.id;
                        const roleBadgeColor =
                            u.role === 'admin'
                                ? { bg: 'rgba(224,138,62,.2)', color: 'var(--color-admin-accent)' }
                                : u.role === 'merchant'
                                ? { bg: 'rgba(125,138,62,.22)', color: '#a8ca65' }
                                : { bg: 'var(--color-admin-chip)', color: 'var(--color-admin-mut)' };

                        return (
                            <div key={u.id} className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3" style={cardStyle}>
                                <div>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                                        <span style={{ fontWeight: 700, fontSize: 14 }}>{u.name}</span>
                                        <span style={{
                                            fontSize: 10, fontWeight: 800, textTransform: 'uppercase',
                                            padding: '3px 8px', borderRadius: 7,
                                            background: roleBadgeColor.bg, color: roleBadgeColor.color,
                                        }}>
                                            {u.role}
                                        </span>
                                        {u.subscription_tier === 'paid' && (
                                            <span style={{
                                                fontSize: 10, fontWeight: 800, padding: '3px 8px', borderRadius: 7,
                                                background: 'rgba(224,178,62,.18)', color: 'var(--color-admin-accent2)',
                                            }}>
                                                Member VIP
                                            </span>
                                        )}
                                    </div>
                                    <p style={{ fontSize: 12, color: 'var(--color-admin-mut)', marginTop: 4 }}>
                                        {u.email} · Terdaftar {u.created_at}
                                    </p>
                                </div>

                                <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                                    {isSelf ? (
                                        <span style={{ fontSize: 11.5, color: 'var(--color-admin-mut)', fontStyle: 'italic' }}>
                                            Akun Anda (Admin Aktif)
                                        </span>
                                    ) : (
                                        (['user', 'merchant', 'admin'] as const).map((r) => (
                                            <button
                                                key={r}
                                                type="button"
                                                disabled={u.role === r}
                                                onClick={() => router.put(`/admin/users/${u.id}/role`, { role: r }, { preserveScroll: true })}
                                                style={{
                                                    ...btnStyle(u.role === r ? 'accent' : 'neutral'),
                                                    opacity: u.role === r ? 1 : 0.85,
                                                    padding: '6px 11px',
                                                    fontSize: 11.5,
                                                }}
                                            >
                                                {r === 'user' ? 'Penikmat (User)' : r === 'merchant' ? 'Mitra Warung' : 'Admin'}
                                            </button>
                                        ))
                                    )}
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}

            {activeTab === 'support' && (
                <div className="grid grid-cols-1 lg:grid-cols-[320px_1fr]" style={{ gap: 16 }}>
                    <div style={{ ...cardStyle, padding: 14, display: 'flex', flexDirection: 'column', gap: 8, maxHeight: 560, overflowY: 'auto' }}>
                        <h2 style={{ fontFamily: 'var(--font-admin-display)', fontSize: 14.5, fontWeight: 700, padding: '4px 6px' }}>
                            Percakapan Masuk ({supportThreads.length})
                        </h2>
                        {supportThreads.length === 0 ? (
                            <p style={{ fontSize: 12.5, color: 'var(--color-admin-mut)', padding: 16 }}>
                                Belum ada pesan CS dari pengguna.
                            </p>
                        ) : (
                            supportThreads.map((thread) => {
                                const isSelected = activeThread?.user_id === thread.user_id;
                                return (
                                    <button
                                        key={thread.user_id}
                                        type="button"
                                        onClick={() => setSelectedThreadUserId(thread.user_id)}
                                        style={{
                                            textAlign: 'left',
                                            padding: '11px 12px',
                                            borderRadius: 12,
                                            cursor: 'pointer',
                                            border: '1px solid ' + (isSelected ? 'var(--color-admin-accent)' : 'var(--color-admin-line)'),
                                            background: isSelected ? 'rgba(224,138,62,.14)' : 'var(--color-admin-bg)',
                                            color: 'var(--color-admin-ink)',
                                        }}
                                    >
                                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
                                            <span style={{ fontWeight: 700, fontSize: 13 }} className="truncate">{thread.user_name}</span>
                                            {thread.awaiting_reply && (
                                                <span style={{
                                                    fontSize: 9.5, fontWeight: 800, padding: '2px 7px', borderRadius: 6,
                                                    background: 'var(--color-admin-accent)', color: '#fff', flexShrink: 0,
                                                }}>
                                                    Perlu Balas
                                                </span>
                                            )}
                                        </div>
                                        <p style={{ fontSize: 11.5, color: 'var(--color-admin-mut)', marginTop: 4 }} className="truncate">
                                            {thread.last_message}
                                        </p>
                                        <p style={{ fontSize: 10, color: 'var(--color-admin-mut)', opacity: 0.75, marginTop: 4 }}>
                                            {thread.user_role.toUpperCase()} · {thread.last_at}
                                        </p>
                                    </button>
                                );
                            })
                        )}
                    </div>

                    <div style={{ ...cardStyle, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', minHeight: 420 }}>
                        {activeThread ? (
                            <>
                                <div>
                                    <div style={{ paddingBottom: 12, marginBottom: 14, borderBottom: '1px solid var(--color-admin-line)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                                        <div>
                                            <h3 style={{ fontFamily: 'var(--font-admin-display)', fontSize: 15, fontWeight: 700 }}>
                                                {activeThread.user_name}
                                            </h3>
                                            <p style={{ fontSize: 12, color: 'var(--color-admin-mut)' }}>
                                                {activeThread.user_email} · Role: {activeThread.user_role} {activeThread.subscription_tier === 'paid' ? '· Member VIP' : ''}
                                            </p>
                                        </div>
                                    </div>

                                    <div style={{ display: 'flex', flexDirection: 'column', gap: 10, maxHeight: 340, overflowY: 'auto', paddingRight: 4 }}>
                                        {activeThread.messages.map((m) => {
                                            const fromAdmin = m.sender_type === 'cs';
                                            return (
                                                <div
                                                    key={m.id}
                                                    style={{
                                                        alignSelf: fromAdmin ? 'flex-end' : 'flex-start',
                                                        maxWidth: '82%',
                                                        padding: '10px 14px',
                                                        borderRadius: 14,
                                                        background: fromAdmin ? 'var(--color-admin-accent)' : 'var(--color-admin-bg)',
                                                        border: fromAdmin ? 'none' : '1px solid var(--color-admin-line)',
                                                        color: fromAdmin ? '#fff' : 'var(--color-admin-ink)',
                                                        fontSize: 12.5,
                                                        lineHeight: 1.5,
                                                    }}
                                                >
                                                    <div style={{ fontSize: 10, fontWeight: 700, opacity: 0.8, marginBottom: 3 }}>
                                                        {fromAdmin ? 'Tim CS / Admin' : activeThread.user_name} · {m.created_at}
                                                    </div>
                                                    <div>{m.message}</div>
                                                </div>
                                            );
                                        })}
                                    </div>
                                </div>

                                <form
                                    onSubmit={(e) => handleSendSupportReply(e, activeThread.user_id)}
                                    style={{ marginTop: 16, paddingTop: 14, borderTop: '1px solid var(--color-admin-line)', display: 'flex', gap: 8 }}
                                >
                                    <input
                                        type="text"
                                        placeholder={`Balas pesan ke ${activeThread.user_name}...`}
                                        value={csReplyText}
                                        onChange={(e) => setCsReplyText(e.target.value)}
                                        style={{ ...inputStyle, flex: 1 }}
                                    />
                                    <button type="submit" style={btnStyle('approve')}>
                                        <span className="material-symbols-outlined" style={{ fontSize: 15 }}>send</span>
                                        Kirim Balasan
                                    </button>
                                </form>
                            </>
                        ) : (
                            <div style={{ textAlign: 'center', padding: 48, color: 'var(--color-admin-mut)', fontSize: 13 }}>
                                Pilih percakapan pengguna di sebelah kiri untuk membaca dan membalas pesan CS.
                            </div>
                        )}
                    </div>
                </div>
            )}

            {activeTab === 'logs' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                    <div style={{ ...cardStyle, padding: 14, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
                        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                            {[
                                { id: 'all', label: `Semua (${activityLogs.length})` },
                                { id: 'admin', label: `Admin (${activityLogs.filter((l) => l.actor_role === 'admin').length})` },
                                { id: 'merchant', label: `Merchant (${activityLogs.filter((l) => l.actor_role === 'merchant').length})` },
                                { id: 'user', label: `User (${activityLogs.filter((l) => l.actor_role === 'user').length})` },
                            ].map((f) => (
                                <button
                                    key={f.id}
                                    type="button"
                                    onClick={() => setLogRoleFilter(f.id)}
                                    style={{
                                        ...btnStyle(logRoleFilter === f.id ? 'accent' : 'neutral'),
                                        padding: '6px 12px',
                                        fontSize: 11.5,
                                    }}
                                >
                                    {f.label}
                                </button>
                            ))}
                        </div>

                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flex: '1 1 240px', maxWidth: 340 }}>
                            <span className="material-symbols-outlined" style={{ fontSize: 17, color: 'var(--color-admin-mut)' }}>search</span>
                            <input
                                type="text"
                                placeholder="Cari aktivitas, aktor, nama toko..."
                                value={logSearch}
                                onChange={(e) => setLogSearch(e.target.value)}
                                style={{ ...inputStyle, width: '100%' }}
                            />
                        </div>
                    </div>

                    {(() => {
                        const q = logSearch.trim().toLowerCase();
                        const visibleLogs = activityLogs.filter((l) => {
                            if (logRoleFilter !== 'all' && l.actor_role !== logRoleFilter) return false;
                            if (!q) return true;
                            const hay = `${l.title} ${l.description || ''} ${l.actor_name} ${l.category} ${l.action}`.toLowerCase();
                            return hay.includes(q);
                        });

                        if (visibleLogs.length === 0) {
                            return (
                                <div style={{ ...cardStyle, textAlign: 'center', padding: 48, color: 'var(--color-admin-mut)' }}>
                                    <span className="material-symbols-outlined" style={{ fontSize: 38, marginBottom: 8, display: 'block', opacity: 0.6 }}>history</span>
                                    Belum ada catatan log aktivitas yang cocok.
                                </div>
                            );
                        }

                        return visibleLogs.map((log) => {
                            const roleBadge =
                                log.actor_role === 'admin'
                                    ? { bg: 'rgba(224,138,62,.18)', color: 'var(--color-admin-accent)', label: 'ADMIN' }
                                    : log.actor_role === 'merchant'
                                      ? { bg: 'rgba(47,143,87,.18)', color: '#7de0a5', label: 'MERCHANT' }
                                      : { bg: 'rgba(148,163,184,.18)', color: '#cbd5e1', label: log.actor_role.toUpperCase() };

                            return (
                                <div key={log.id} style={{ ...cardStyle, padding: '16px 18px', display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 14, flexWrap: 'wrap' }}>
                                    <div style={{ flex: 1, minWidth: 240 }}>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 5 }}>
                                            <span style={{ fontSize: 10, fontWeight: 800, padding: '3px 8px', borderRadius: 999, background: roleBadge.bg, color: roleBadge.color }}>
                                                {roleBadge.label}
                                            </span>
                                            <span style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--color-admin-ink)' }}>
                                                {log.actor_name}
                                            </span>
                                            <span style={{ fontSize: 11, color: 'var(--color-admin-mut)' }}>
                                                · {log.category}
                                            </span>
                                        </div>
                                        <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--color-admin-ink)' }}>
                                            {log.title}
                                        </div>
                                        {log.description && (
                                            <p style={{ fontSize: 12.5, color: 'var(--color-admin-mut)', marginTop: 4, lineHeight: 1.5 }}>
                                                {log.description}
                                            </p>
                                        )}
                                    </div>
                                    <span style={{ fontSize: 11.5, color: 'var(--color-admin-mut)', whiteSpace: 'nowrap' }}>
                                        {log.created_at || '-'}
                                    </span>
                                </div>
                            );
                        });
                    })()}
                </div>
            )}
            {/* Modal Detail Peninjauan Tempat Baru */}
            {detailSpot && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center p-4"
                    style={{ background: 'rgba(0,0,0,0.68)', backdropFilter: 'blur(4px)' }}
                    onClick={() => setDetailSpot(null)}
                >
                    <div
                        className="w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden"
                        style={{
                            background: 'var(--color-admin-surface)',
                            border: '1px solid var(--color-admin-line)',
                            borderRadius: 20,
                            color: 'var(--color-admin-ink)',
                        }}
                        onClick={(e) => e.stopPropagation()}
                    >
                        {/* Modal Header */}
                        <div
                            style={{
                                padding: '18px 22px',
                                borderBottom: '1px solid var(--color-admin-line)',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                gap: 12,
                            }}
                        >
                            <div className="min-w-0">
                                <span style={{ fontSize: 10.5, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.06em', color: 'var(--color-admin-accent)' }}>
                                    Peninjauan Pengajuan Tempat Baru
                                </span>
                                <h2 className="truncate" style={{ fontFamily: 'var(--font-admin-display)', fontSize: 19, fontWeight: 800, marginTop: 2 }}>
                                    {detailSpot.name}
                                </h2>
                            </div>
                            <button type="button" onClick={() => setDetailSpot(null)} style={iconBtnStyle} aria-label="Tutup">
                                <span className="material-symbols-outlined" style={{ fontSize: 18 }}>close</span>
                            </button>
                        </div>

                        {/* Modal Body */}
                        <div className="p-5 md:p-6 overflow-y-auto space-y-5">
                            {/* Photos */}
                            <div>
                                <p style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--color-admin-mut)', marginBottom: 8, textTransform: 'uppercase', letterSpacing: '.05em' }}>
                                    Foto Tempat ({detailSpot.media?.length || (detailSpot.image_url ? 1 : 0)})
                                </p>
                                {detailSpot.media && detailSpot.media.length > 0 ? (
                                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                                        {detailSpot.media.map((m) => (
                                            <a key={m.id} href={m.original_url} target="_blank" rel="noopener noreferrer">
                                                <img
                                                    src={m.original_url}
                                                    alt={detailSpot.name}
                                                    className="w-full h-36 object-cover rounded-xl"
                                                    style={{ border: '1px solid var(--color-admin-line)' }}
                                                />
                                            </a>
                                        ))}
                                    </div>
                                ) : detailSpot.image_url ? (
                                    <img
                                        src={detailSpot.image_url}
                                        alt={detailSpot.name}
                                        className="w-full max-h-56 object-cover rounded-xl"
                                        style={{ border: '1px solid var(--color-admin-line)' }}
                                    />
                                ) : (
                                    <div
                                        style={{
                                            padding: 16,
                                            borderRadius: 12,
                                            background: 'var(--color-admin-bg)',
                                            border: '1px dashed var(--color-admin-line)',
                                            fontSize: 12.5,
                                            color: 'var(--color-admin-mut)',
                                        }}
                                    >
                                        Pengaju belum mengunggah foto tempat.
                                    </div>
                                )}
                            </div>

                            {/* Key Info Grid */}
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                {[
                                    { label: 'Kategori', value: detailSpot.category?.name || '-' },
                                    { label: 'Harga Rata-rata', value: detailSpot.price ? `Rp ${Number(detailSpot.price).toLocaleString('id-ID')}` : '-' },
                                    { label: 'Pengaju / Pemilik', value: detailSpot.owner?.name || detailSpot.submitted_by?.name || '-' },
                                    { label: 'Tanggal Submit', value: new Date(detailSpot.created_at).toLocaleString('id-ID') },
                                    { label: 'Jam Operasional', value: detailSpot.opening_hours || 'Belum diisi' },
                                    { label: 'No. WhatsApp / Telepon', value: detailSpot.contact_phone || 'Belum diisi' },
                                ].map((row) => (
                                    <div
                                        key={row.label}
                                        style={{
                                            padding: '10px 14px',
                                            borderRadius: 12,
                                            background: 'var(--color-admin-bg)',
                                            border: '1px solid var(--color-admin-line)',
                                        }}
                                    >
                                        <span style={{ display: 'block', fontSize: 10.5, fontWeight: 700, color: 'var(--color-admin-mut)', textTransform: 'uppercase' }}>
                                            {row.label}
                                        </span>
                                        <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--color-admin-ink)' }}>
                                            {row.value}
                                        </span>
                                    </div>
                                ))}
                            </div>

                            {/* Full Description */}
                            <div
                                style={{
                                    padding: 14,
                                    borderRadius: 12,
                                    background: 'var(--color-admin-bg)',
                                    border: '1px solid var(--color-admin-line)',
                                }}
                            >
                                <span style={{ display: 'block', fontSize: 10.5, fontWeight: 700, color: 'var(--color-admin-mut)', textTransform: 'uppercase', marginBottom: 6 }}>
                                    Deskripsi Lengkap
                                </span>
                                <p style={{ fontSize: 13, lineHeight: 1.6, color: 'var(--color-admin-ink)', whiteSpace: 'pre-wrap' }}>
                                    {detailSpot.description || '-'}
                                </p>
                            </div>

                            {/* Address & Coordinates */}
                            <div
                                style={{
                                    padding: 14,
                                    borderRadius: 12,
                                    background: 'var(--color-admin-bg)',
                                    border: '1px solid var(--color-admin-line)',
                                    display: 'flex',
                                    flexWrap: 'wrap',
                                    alignItems: 'center',
                                    justifyContent: 'space-between',
                                    gap: 10,
                                }}
                            >
                                <div>
                                    <span style={{ display: 'block', fontSize: 10.5, fontWeight: 700, color: 'var(--color-admin-mut)', textTransform: 'uppercase', marginBottom: 4 }}>
                                        Alamat &amp; Koordinat
                                    </span>
                                    <p style={{ fontSize: 13, color: 'var(--color-admin-ink)' }}>{detailSpot.address || 'Alamat belum diisi'}</p>
                                    <p style={{ fontSize: 11.5, color: 'var(--color-admin-mut)', marginTop: 2, fontFamily: 'monospace' }}>
                                        {detailSpot.latitude}, {detailSpot.longitude}
                                    </p>
                                </div>
                                {detailSpot.latitude && detailSpot.longitude && (
                                    <a
                                        href={`https://www.google.com/maps?q=${detailSpot.latitude},${detailSpot.longitude}`}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        style={{ ...btnStyle('neutral'), textDecoration: 'none' }}
                                    >
                                        <span className="material-symbols-outlined" style={{ fontSize: 15 }}>map</span>
                                        Cek di Google Maps
                                    </a>
                                )}
                            </div>

                            {/* Tags */}
                            {detailSpot.tags && detailSpot.tags.length > 0 && (
                                <div>
                                    <span style={{ display: 'block', fontSize: 10.5, fontWeight: 700, color: 'var(--color-admin-mut)', textTransform: 'uppercase', marginBottom: 6 }}>
                                        Wilayah &amp; Tag
                                    </span>
                                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                                        {detailSpot.tags.map((tag) => (
                                            <span
                                                key={tag.id}
                                                style={{
                                                    fontSize: 11,
                                                    fontWeight: 600,
                                                    padding: '5px 10px',
                                                    borderRadius: 8,
                                                    background: 'var(--color-admin-chip)',
                                                    color: 'var(--color-admin-chip-ink)',
                                                }}
                                            >
                                                {tag.name}
                                            </span>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {/* Menu Items */}
                            <div>
                                <span style={{ display: 'block', fontSize: 10.5, fontWeight: 700, color: 'var(--color-admin-mut)', textTransform: 'uppercase', marginBottom: 8 }}>
                                    Daftar Menu ({Array.isArray(detailSpot.menu_items) ? detailSpot.menu_items.length : 0})
                                </span>
                                {Array.isArray(detailSpot.menu_items) && detailSpot.menu_items.length > 0 ? (
                                    <div className="space-y-2">
                                        {detailSpot.menu_items.map((m, i) => (
                                            <div
                                                key={i}
                                                style={{
                                                    padding: '10px 14px',
                                                    borderRadius: 12,
                                                    background: 'var(--color-admin-bg)',
                                                    border: '1px solid var(--color-admin-line)',
                                                    display: 'flex',
                                                    alignItems: 'center',
                                                    justifyContent: 'space-between',
                                                    gap: 12,
                                                }}
                                            >
                                                <div className="min-w-0">
                                                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                                                        <b style={{ fontSize: 13 }}>{m.name || 'Tanpa Nama'}</b>
                                                        {m.badge && (
                                                            <span style={{ fontSize: 10, fontWeight: 700, padding: '2px 7px', borderRadius: 999, background: 'rgba(224,138,62,.18)', color: 'var(--color-admin-accent)' }}>
                                                                {m.badge}
                                                            </span>
                                                        )}
                                                    </div>
                                                    {m.desc && (
                                                        <p style={{ fontSize: 11.5, color: 'var(--color-admin-mut)', marginTop: 2 }}>{m.desc}</p>
                                                    )}
                                                </div>
                                                <div style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                                                    <b style={{ fontSize: 13, color: 'var(--color-admin-accent)' }}>
                                                        Rp {Number(m.price || 0).toLocaleString('id-ID')}
                                                    </b>
                                                    {m.original_price && Number(m.original_price) > 0 && (
                                                        <div style={{ fontSize: 11, color: 'var(--color-admin-mut)', textDecoration: 'line-through' }}>
                                                            Rp {Number(m.original_price).toLocaleString('id-ID')}
                                                        </div>
                                                    )}
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                ) : (
                                    <div
                                        style={{
                                            padding: 14,
                                            borderRadius: 12,
                                            background: 'var(--color-admin-bg)',
                                            border: '1px dashed var(--color-admin-line)',
                                            fontSize: 12.5,
                                            color: 'var(--color-admin-mut)',
                                        }}
                                    >
                                        Belum ada daftar menu yang ditambahkan pengaju.
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* Modal Footer Actions */}
                        <div
                            style={{
                                padding: '14px 22px',
                                borderTop: '1px solid var(--color-admin-line)',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                gap: 10,
                                flexWrap: 'wrap',
                            }}
                        >
                            <a
                                href={`/spot/${detailSpot.id}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                style={{ ...btnStyle('neutral'), textDecoration: 'none' }}
                            >
                                <span className="material-symbols-outlined" style={{ fontSize: 15 }}>open_in_new</span>
                                Buka Preview Halaman
                            </a>
                            <div style={{ display: 'flex', gap: 8 }}>
                                <button
                                    type="button"
                                    onClick={() => {
                                        const id = detailSpot.id;
                                        setDetailSpot(null);
                                        router.post(`/admin/spots/${id}/reject`);
                                    }}
                                    style={btnStyle('reject')}
                                >
                                    <span className="material-symbols-outlined" style={{ fontSize: 15 }}>close</span>
                                    Tolak
                                </button>
                                <button
                                    type="button"
                                    onClick={() => {
                                        const id = detailSpot.id;
                                        setDetailSpot(null);
                                        router.post(`/admin/spots/${id}/approve`);
                                    }}
                                    style={btnStyle('approve')}
                                >
                                    <span className="material-symbols-outlined" style={{ fontSize: 15 }}>check</span>
                                    Setujui
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </AdminLayout>
    );
}
