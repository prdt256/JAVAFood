import React, { useState } from 'react';
import { Head, Link, router, useForm, usePage } from '@inertiajs/react';
import axios from 'axios';
import MerchantLayout from '@/Layouts/MerchantLayout';
import { openMidtransSnap, pushPaymentSuccessToast } from '@/utils/midtrans';

interface PromoMeta {
    order_id: string;
    package_name: string;
    amount: number;
    paid_at?: string | null;
    payment_method?: string | null;
    created_at?: string | null;
}

interface SpotEntry {
    id: number;
    name: string;
    address: string;
    price: number;
    status: string;
    is_promoted: boolean;
    category_name: string;
    image_url: string;
    active_promo: PromoMeta | null;
    pending_promo: PromoMeta | null;
}

const packages = [
    {
        id: 'basic',
        tier: 'Standard',
        name: 'Silver',
        price: 50000,
        priceLabel: 'Rp 50.000',
        period: '/7 hari',
        features: [
            { text: 'Prioritas pencarian naik', included: true },
            { text: 'Laporan analitik dasar', included: true },
            { text: 'Badge "Unggulan & Mitra Promosi"', included: true },
            { text: 'Sorotan media sosial', included: false },
        ],
        popular: false,
    },
    {
        id: 'premium',
        tier: 'Rekomendasi',
        name: 'Gold',
        price: 150000,
        priceLabel: 'Rp 150.000',
        period: '/15 hari',
        features: [
            { text: 'Tampil di Hero Carousel Halaman Jelajah', included: true },
            { text: 'Prioritas pencarian tinggi', included: true },
            { text: 'Metrik performa lanjutan', included: true },
            { text: 'Sorotan media sosial', included: true },
        ],
        popular: true,
    },
    {
        id: 'ultra',
        tier: 'Premium',
        name: 'Platinum',
        price: 300000,
        priceLabel: 'Rp 300.000',
        period: '/30 hari',
        features: [
            { text: 'Posisi teratas Hero Carousel & Pilihan Jawa', included: true },
            { text: 'Pendampingan kurator prioritas', included: true },
            { text: 'Badge "Unggulan" emas selama 30 hari', included: true },
            { text: 'Prioritas di semua filter wilayah', included: true },
        ],
        popular: false,
    },
];

const paymentMethods = [
    {
        id: 'Midtrans Snap',
        name: 'Bayar Otomatis (Midtrans Snap)',
        detail: 'QRIS, Virtual Account (BCA/BRI/BNI/Mandiri), GoPay — aktif instan',
        icon: 'bolt',
        isEmergency: false,
    },
    {
        id: 'QRIS Manual JAVAFood',
        name: 'QRIS Resmi JAVAFood (Darurat)',
        detail: 'NMID: ID102600882910 (a.n. JAVAFood)',
        icon: 'qr_code_2',
        isEmergency: true,
    },
    {
        id: 'Transfer Bank BCA',
        name: 'Transfer Bank BCA (Darurat)',
        detail: '8801 2994 0221 (a.n. JAVAFood Nusantara)',
        icon: 'account_balance',
        isEmergency: true,
    },
    {
        id: 'Transfer Bank Mandiri',
        name: 'Transfer Bank Mandiri (Darurat)',
        detail: '1360 0812 9940 2 (a.n. JAVAFood Nusantara)',
        icon: 'account_balance',
        isEmergency: true,
    },
    {
        id: 'E-Wallet (DANA / GoPay)',
        name: 'E-Wallet Manual (Darurat)',
        detail: '0815-7588-5658 (a.n. JAVAFood Official)',
        icon: 'account_balance_wallet',
        isEmergency: true,
    },
];

const stepperSteps = [
    { id: 1, label: 'Pilih Paket', icon: 'local_offer' },
    { id: 2, label: 'Detail Toko', icon: 'store' },
    { id: 3, label: 'Pengajuan Admin', icon: 'verified_user' },
];

export default function Promotion() {
    const { spots = [], flash } = usePage<{
        spots: SpotEntry[];
        flash?: { success?: string };
    }>().props;

    const [wizardOpen, setWizardOpen] = useState(false);
    const [step, setStep] = useState(1);
    const [snapSubmitting, setSnapSubmitting] = useState(false);
    const [snapError, setSnapError] = useState<string | null>(null);

    const promotedSpots = spots.filter((s) => s.is_promoted);
    const unpromotedSpots = spots.filter((s) => !s.is_promoted);
    const pendingSpots = spots.filter((s) => s.pending_promo !== null);

    const { data, setData, post, processing } = useForm({
        spot_id: (unpromotedSpots[0]?.id ?? spots[0]?.id ?? '') as number | string,
        package: 'premium',
        payment_method: 'Midtrans Snap',
        sender_note: '',
    });

    const selectedPkg = packages.find((p) => p.id === data.package) || packages[1];
    const targetSpot = spots.find((s) => s.id === Number(data.spot_id));
    const activePaymentMethod = paymentMethods.find((m) => m.id === data.payment_method) || paymentMethods[0];

    const openWizardForSpot = (spotId?: number) => {
        if (spotId) {
            setData('spot_id', spotId);
        } else if (!data.spot_id && spots.length > 0) {
            setData('spot_id', (unpromotedSpots[0] ?? spots[0]).id);
        }
        setStep(1);
        setWizardOpen(true);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setSnapError(null);

        if (data.payment_method === 'Midtrans Snap') {
            setSnapSubmitting(true);
            try {
                const res = await axios.post('/transactions', {
                    spot_id: data.spot_id,
                    package: data.package,
                    payment_method: 'Midtrans Snap',
                });

                const { snap_token, client_key, snap_js_url, order_id } = res.data || {};
                if (!snap_token || !client_key || !snap_js_url) {
                    setSnapError('Token Midtrans gagal dibuat. Gunakan Jalur Darurat (Manual Admin) bila perlu.');
                    setSnapSubmitting(false);
                    return;
                }

                setSnapSubmitting(false);
                setWizardOpen(false);

                await openMidtransSnap({
                    snapToken: snap_token,
                    clientKey: client_key,
                    snapJsUrl: snap_js_url,
                    onSuccess: async () => {
                        try {
                            await axios.post(`/payments/${encodeURIComponent(order_id)}/verify-midtrans`);
                            pushPaymentSuccessToast({
                                title: 'Pembayaran Promosi Berhasil!',
                                message: `${selectedPkg.name} untuk ${targetSpot?.name || 'toko Anda'} sudah aktif.`,
                                orderId: order_id,
                            });
                        } finally {
                            router.visit('/merchant/payments');
                        }
                    },
                    onPending: () => router.visit('/merchant/payments'),
                    onError: () => router.visit('/merchant/payments'),
                    onClose: () => router.visit('/merchant/payments'),
                });
            } catch (err: any) {
                setSnapError(
                    err?.response?.data?.message ||
                        'Gagal memulai Midtrans Snap. Silakan pilih Jalur Darurat (Manual Admin).'
                );
                setSnapSubmitting(false);
            }
            return;
        }

        post('/transactions', {
            onSuccess: () => setWizardOpen(false),
        });
    };

    return (
        <>
            <Head title="Promosi Toko" />
            <div className="max-w-5xl mx-auto px-4 md:px-8 py-8 space-y-8">
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                        <h1 className="font-display text-3xl font-bold tracking-tight text-ink-900">Promosi Toko</h1>
                        <p className="text-ink-500 mt-1 text-sm">
                            Pantau toko yang sudah aktif dipromosikan di Hero Carousel Jelajah &amp; ajukan paket promosi baru.
                        </p>
                    </div>
                    {spots.length > 0 ? (
                        <button
                            type="button"
                            onClick={() => openWizardForSpot()}
                            className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-primary hover:bg-primary/90 text-white text-sm font-bold shadow-md shadow-primary/20 transition-all cursor-pointer self-start sm:self-auto shrink-0"
                        >
                            <span className="material-symbols-outlined text-lg">add_circle</span>
                            Ajukan Promosi Baru
                        </button>
                    ) : (
                        <Link
                            href="/merchant/shop/create"
                            className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-primary hover:bg-primary/90 text-white text-sm font-bold shadow-md shadow-primary/20 transition-all self-start sm:self-auto shrink-0"
                        >
                            <span className="material-symbols-outlined text-lg">add_business</span>
                            Daftarkan Toko Dulu
                        </Link>
                    )}
                </div>

                {flash?.success && (
                    <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-300 text-emerald-950 text-xs sm:text-sm font-bold flex items-center gap-2.5">
                        <span className="material-symbols-outlined text-emerald-600 text-xl shrink-0">check_circle</span>
                        <span>{flash.success}</span>
                    </div>
                )}

                {/* Summary Strip */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="bg-surface rounded-2xl border border-ink-300 p-5 flex items-center gap-4">
                        <div className="h-12 w-12 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                            <span className="material-symbols-outlined text-2xl">verified</span>
                        </div>
                        <div>
                            <p className="text-[11px] font-bold text-ink-400 uppercase tracking-wider">Sudah Dipromosikan</p>
                            <p className="font-display text-2xl font-bold text-ink-900">{promotedSpots.length} Toko</p>
                        </div>
                    </div>
                    <div className="bg-surface rounded-2xl border border-ink-300 p-5 flex items-center gap-4">
                        <div className="h-12 w-12 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
                            <span className="material-symbols-outlined text-2xl">pending_actions</span>
                        </div>
                        <div>
                            <p className="text-[11px] font-bold text-ink-400 uppercase tracking-wider">Menunggu Admin</p>
                            <p className="font-display text-2xl font-bold text-ink-900">{pendingSpots.length} Pengajuan</p>
                        </div>
                    </div>
                    <div className="bg-surface rounded-2xl border border-ink-300 p-5 flex items-center gap-4">
                        <div className="h-12 w-12 rounded-xl bg-chip text-primary flex items-center justify-center shrink-0">
                            <span className="material-symbols-outlined text-2xl">storefront</span>
                        </div>
                        <div>
                            <p className="text-[11px] font-bold text-ink-400 uppercase tracking-wider">Belum Dipromosikan</p>
                            <p className="font-display text-2xl font-bold text-ink-900">{unpromotedSpots.length} Toko</p>
                        </div>
                    </div>
                </div>

                {/* Section 1: Tempat yang Sudah Dipromosikan */}
                <section className="space-y-4">
                    <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-2">
                            <span className="material-symbols-outlined text-emerald-600">campaign</span>
                            <h2 className="font-display text-xl font-bold text-ink-900">
                                Tempat yang Sudah Dipromosikan ({promotedSpots.length})
                            </h2>
                        </div>
                        <Link href="/merchant/payments" className="text-xs font-bold text-primary hover:underline">
                            Lihat Riwayat Transaksi →
                        </Link>
                    </div>

                    {promotedSpots.length > 0 ? (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {promotedSpots.map((spot) => (
                                <div
                                    key={spot.id}
                                    className="bg-surface rounded-2xl border-2 border-emerald-500/40 p-5 shadow-sm flex flex-col justify-between gap-4"
                                >
                                    <div className="flex items-start gap-4">
                                        <img
                                            src={spot.image_url}
                                            alt={spot.name}
                                            onError={(e) => {
                                                e.currentTarget.onerror = null;
                                                e.currentTarget.src = '/images/food/nasi.webp';
                                            }}
                                            className="w-20 h-20 rounded-xl object-cover bg-chip shrink-0 border border-ink-200"
                                        />
                                        <div className="min-w-0 flex-1">
                                            <div className="flex flex-wrap items-center gap-1.5 mb-1.5">
                                                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[11px] font-extrabold">
                                                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-600" />
                                                    Aktif Dipromosikan
                                                </span>
                                                <span className="px-2 py-0.5 rounded-full bg-chip text-chip-ink text-[10px] font-bold">
                                                    {spot.category_name}
                                                </span>
                                            </div>
                                            <h3 className="font-display font-bold text-base text-ink-900 truncate">{spot.name}</h3>
                                            <p className="text-xs text-ink-500 truncate mt-0.5">{spot.address}</p>
                                            {spot.active_promo ? (
                                                <p className="text-[11px] text-emerald-700 font-semibold mt-2">
                                                    Paket: <strong>{spot.active_promo.package_name}</strong>
                                                    {spot.active_promo.paid_at ? ` · Disetujui ${spot.active_promo.paid_at}` : ''}
                                                    {' '}({spot.active_promo.order_id})
                                                </p>
                                            ) : (
                                                <p className="text-[11px] text-emerald-700 font-semibold mt-2">
                                                    Status promosi aktif di beranda &amp; jelajah JAVAFood
                                                </p>
                                            )}
                                        </div>
                                    </div>

                                    <div className="flex items-center gap-2 pt-3 border-t border-ink-200">
                                        <Link
                                            href={`/spot/${spot.id}`}
                                            className="flex-1 py-2 px-3 rounded-xl bg-ink-100 hover:bg-ink-200 text-ink-700 text-xs font-bold text-center transition-colors"
                                        >
                                            Lihat di Jelajah
                                        </Link>
                                        <button
                                            type="button"
                                            onClick={() => openWizardForSpot(spot.id)}
                                            className="flex-1 py-2 px-3 rounded-xl bg-primary/10 hover:bg-primary/20 text-primary text-xs font-extrabold transition-colors cursor-pointer"
                                        >
                                            Perpanjang / Upgrade
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div className="bg-surface rounded-2xl border border-dashed border-ink-300 p-8 text-center">
                            <div className="h-14 w-14 rounded-2xl bg-chip text-primary flex items-center justify-center mx-auto mb-3">
                                <span className="material-symbols-outlined text-3xl">campaign</span>
                            </div>
                            <h3 className="font-display font-bold text-base text-ink-900">Belum Ada Tempat yang Dipromosikan</h3>
                            <p className="text-xs text-ink-500 mt-1 max-w-md mx-auto">
                                Pilih toko Anda di bawah atau klik tombol ajukan promosi untuk tampil di Hero Carousel halaman Jelajah.
                            </p>
                            {spots.length > 0 && (
                                <button
                                    type="button"
                                    onClick={() => openWizardForSpot()}
                                    className="mt-4 inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-primary hover:bg-primary/90 text-white text-xs font-bold cursor-pointer"
                                >
                                    <span className="material-symbols-outlined text-base">local_offer</span>
                                    Lihat Pilihan Paket Promosi
                                </button>
                            )}
                        </div>
                    )}
                </section>

                {/* Section 2: Pengajuan Menunggu Verifikasi Admin */}
                {pendingSpots.length > 0 && (
                    <section className="space-y-3">
                        <h2 className="font-display text-lg font-bold text-ink-900 flex items-center gap-2">
                            <span className="material-symbols-outlined text-amber-600">pending_actions</span>
                            Menunggu Verifikasi Admin ({pendingSpots.length})
                        </h2>
                        <div className="space-y-3">
                            {pendingSpots.map((spot) => (
                                <div
                                    key={`pending-${spot.id}`}
                                    className="bg-amber-50/70 border border-amber-300 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                                >
                                    <div className="flex items-center gap-3 min-w-0">
                                        <span className="material-symbols-outlined text-amber-700 text-2xl shrink-0">hourglass_top</span>
                                        <div className="min-w-0">
                                            <p className="font-display font-bold text-sm text-ink-900 truncate">
                                                {spot.name} — {spot.pending_promo?.package_name}
                                            </p>
                                            <p className="text-xs text-amber-900/90 mt-0.5">
                                                Order <code className="font-mono font-bold">{spot.pending_promo?.order_id}</code> · Rp{' '}
                                                {Number(spot.pending_promo?.amount || 0).toLocaleString('id-ID')} ({spot.pending_promo?.payment_method})
                                            </p>
                                        </div>
                                    </div>
                                    <span className="px-3 py-1 rounded-full bg-amber-200 text-amber-950 text-[11px] font-extrabold self-start sm:self-center shrink-0">
                                        Menunggu Approval Admin
                                    </span>
                                </div>
                            ))}
                        </div>
                    </section>
                )}

                {/* Section 3: Toko Belum Dipromosikan */}
                {unpromotedSpots.length > 0 && (
                    <section className="space-y-4">
                        <h2 className="font-display text-xl font-bold text-ink-900 flex items-center gap-2">
                            <span className="material-symbols-outlined text-primary">storefront</span>
                            Toko Belum Dipromosikan ({unpromotedSpots.length})
                        </h2>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {unpromotedSpots.map((spot) => (
                                <div
                                    key={spot.id}
                                    className="bg-surface rounded-2xl border border-ink-300 p-5 shadow-xs flex flex-col justify-between gap-4"
                                >
                                    <div className="flex items-start gap-4">
                                        <img
                                            src={spot.image_url}
                                            alt={spot.name}
                                            onError={(e) => {
                                                e.currentTarget.onerror = null;
                                                e.currentTarget.src = '/images/food/nasi.webp';
                                            }}
                                            className="w-16 h-16 rounded-xl object-cover bg-chip shrink-0 border border-ink-200"
                                        />
                                        <div className="min-w-0 flex-1">
                                            <div className="flex flex-wrap items-center gap-1.5 mb-1">
                                                <span
                                                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                                        spot.status === 'approved'
                                                            ? 'bg-ink-100 text-ink-700'
                                                            : 'bg-amber-100 text-amber-900'
                                                    }`}
                                                >
                                                    {spot.status === 'approved' ? 'Tayang Publik' : 'Menunggu Review Toko'}
                                                </span>
                                                <span className="px-2 py-0.5 rounded-full bg-chip text-chip-ink text-[10px] font-bold">
                                                    {spot.category_name}
                                                </span>
                                            </div>
                                            <h3 className="font-display font-bold text-base text-ink-900 truncate">{spot.name}</h3>
                                            <p className="text-xs text-ink-500 truncate mt-0.5">{spot.address}</p>
                                        </div>
                                    </div>

                                    <div className="flex items-center justify-between gap-3 pt-3 border-t border-ink-200">
                                        <span className="text-xs text-ink-500">
                                            {spot.pending_promo ? 'Pengajuan sedang dicek Admin' : 'Belum ada promosi aktif'}
                                        </span>
                                        <button
                                            type="button"
                                            onClick={() => openWizardForSpot(spot.id)}
                                            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary hover:bg-primary/90 text-white text-xs font-bold transition-colors cursor-pointer shrink-0"
                                        >
                                            <span className="material-symbols-outlined text-sm">rocket_launch</span>
                                            Promosikan Toko Ini
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </section>
                )}

                {/* Why Promote section */}
                <div className="p-6 bg-chip/40 rounded-2xl border border-ink-300">
                    <h3 className="font-display text-lg font-bold text-ink-900 mb-4 flex items-center gap-2">
                        <span className="material-symbols-outlined text-primary">rocket_launch</span>
                        Kenapa Harus Promosi?
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                        {[
                            { icon: 'trending_up', text: 'Tampil menonjol di Hero Carousel halaman Jelajah' },
                            { icon: 'verified', text: 'Mendapatkan lencana resmi Unggulan & Pilihan Jawa' },
                            { icon: 'admin_panel_settings', text: 'Diverifikasi langsung oleh tim Admin JAVAFood' },
                        ].map((item) => (
                            <div key={item.text} className="flex items-start gap-3">
                                <span className="material-symbols-outlined text-primary mt-0.5">{item.icon}</span>
                                <p className="text-sm text-ink-700 font-medium">{item.text}</p>
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            {/* Modal Wizard Pilih Paket & Pengajuan Promosi */}
            {wizardOpen && (
                <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
                    <div className="bg-background-light rounded-3xl border border-ink-300 shadow-2xl w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden">
                        {/* Modal Header */}
                        <div className="px-6 py-4 bg-surface border-b border-ink-200 flex items-center justify-between gap-4 shrink-0">
                            <div>
                                <h2 className="font-display text-xl font-bold text-ink-900">Pilih Paket &amp; Ajukan Promosi</h2>
                                <p className="text-xs text-ink-500">
                                    Naikkan visibilitas toko Anda melalui verifikasi langsung Admin JAVAFood.
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setWizardOpen(false)}
                                className="w-9 h-9 rounded-full border border-ink-300 bg-surface hover:bg-ink-100 flex items-center justify-center text-ink-600 cursor-pointer shrink-0"
                                aria-label="Tutup modal promosi"
                            >
                                <span className="material-symbols-outlined text-lg">close</span>
                            </button>
                        </div>

                        {/* Modal Body */}
                        <div className="p-6 overflow-y-auto space-y-6">
                            {/* Stepper */}
                            <div className="flex items-center justify-between bg-surface rounded-2xl p-4 border border-ink-300 shadow-xs">
                                {stepperSteps.map((s, idx) => (
                                    <React.Fragment key={s.id}>
                                        <button
                                            type="button"
                                            onClick={() => s.id <= step && setStep(s.id)}
                                            className="flex items-center gap-3 shrink-0 cursor-pointer"
                                        >
                                            <div
                                                className={`h-9 w-9 rounded-xl flex items-center justify-center transition-all duration-300 ${
                                                    step > s.id
                                                        ? 'bg-secondary/20 text-secondary-700'
                                                        : step === s.id
                                                          ? 'bg-primary text-white shadow-md shadow-primary/20'
                                                          : 'bg-chip text-ink-400'
                                                }`}
                                            >
                                                <span className="material-symbols-outlined text-lg">
                                                    {step > s.id ? 'check' : s.icon}
                                                </span>
                                            </div>
                                            <span
                                                className={`hidden sm:block text-sm font-semibold ${
                                                    step >= s.id ? 'text-ink-900' : 'text-ink-400'
                                                }`}
                                            >
                                                {s.label}
                                            </span>
                                        </button>
                                        {idx < stepperSteps.length - 1 && (
                                            <div
                                                className={`flex-1 h-0.5 mx-3 rounded-full transition-colors duration-300 ${
                                                    step > s.id ? 'bg-primary' : 'bg-ink-300'
                                                }`}
                                            />
                                        )}
                                    </React.Fragment>
                                ))}
                            </div>

                            <form onSubmit={handleSubmit}>
                                {/* Step 1: Pricing */}
                                {step === 1 && (
                                    <div>
                                        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 mb-6">
                                            {packages.map((pkg) => (
                                                <div
                                                    key={pkg.name}
                                                    onClick={() => setData('package', pkg.id)}
                                                    className={`flex flex-col gap-4 rounded-2xl p-5 transition-all cursor-pointer relative ${
                                                        data.package === pkg.id
                                                            ? 'border-2 border-primary bg-surface shadow-lg ring-4 ring-primary/10'
                                                            : 'border border-ink-300 bg-surface hover:shadow-md'
                                                    }`}
                                                >
                                                    {pkg.popular && (
                                                        <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-primary text-white text-[10px] font-bold uppercase tracking-widest px-3.5 py-1 rounded-full shadow">
                                                            Paling Populer
                                                        </div>
                                                    )}
                                                    <div>
                                                        <span
                                                            className={`font-bold uppercase tracking-wider text-[10px] ${
                                                                data.package === pkg.id ? 'text-primary' : 'text-ink-400'
                                                            }`}
                                                        >
                                                            {pkg.tier}
                                                        </span>
                                                        <h3 className="font-display text-xl font-bold mt-0.5">{pkg.name}</h3>
                                                        <p className="flex items-baseline gap-1 mt-1.5">
                                                            <span className="font-display text-2xl font-bold tracking-tight text-primary">
                                                                {pkg.priceLabel}
                                                            </span>
                                                            <span className="text-ink-400 text-xs">{pkg.period}</span>
                                                        </p>
                                                    </div>
                                                    <div className="flex flex-col gap-2.5 pt-3 border-t border-ink-200">
                                                        {pkg.features.map((f) => (
                                                            <div
                                                                key={f.text}
                                                                className={`text-xs flex gap-2 ${
                                                                    f.included ? 'text-ink-600' : 'text-ink-400 line-through'
                                                                }`}
                                                            >
                                                                <span
                                                                    className={`material-symbols-outlined text-base ${
                                                                        f.included ? 'text-primary' : 'text-ink-300'
                                                                    }`}
                                                                >
                                                                    {f.included ? 'check_circle' : 'cancel'}
                                                                </span>
                                                                {f.text}
                                                            </div>
                                                        ))}
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                        <div className="flex justify-end gap-3">
                                            <button
                                                type="button"
                                                onClick={() => setWizardOpen(false)}
                                                className="px-5 py-2.5 rounded-xl text-xs font-bold text-ink-600 bg-surface border border-ink-300 hover:bg-ink-100 cursor-pointer"
                                            >
                                                Batal
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => setStep(2)}
                                                className="flex items-center gap-2 px-6 py-2.5 rounded-xl text-sm font-bold bg-primary text-white hover:bg-primary/90 transition-all shadow-md shadow-primary/20 cursor-pointer"
                                            >
                                                Lanjutkan <span className="material-symbols-outlined text-lg">arrow_forward</span>
                                            </button>
                                        </div>
                                    </div>
                                )}

                                {/* Step 2: Shop Details */}
                                {step === 2 && (
                                    <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
                                        <div className="lg:col-span-3 bg-surface rounded-2xl border border-ink-300 p-5">
                                            <h3 className="font-display text-base font-bold mb-4">Pilih Toko untuk Dipromosikan</h3>
                                            {spots.length > 0 ? (
                                                <div className="space-y-2.5">
                                                    {spots.map((spot) => (
                                                        <div
                                                            key={spot.id}
                                                            onClick={() => setData('spot_id', spot.id)}
                                                            className={`flex items-center gap-3 p-3.5 rounded-xl cursor-pointer transition-all ${
                                                                Number(data.spot_id) === spot.id
                                                                    ? 'border-2 border-primary bg-primary/5'
                                                                    : 'border border-ink-300 hover:bg-ink-100'
                                                            }`}
                                                        >
                                                            <div
                                                                className={`h-9 w-9 rounded-xl flex items-center justify-center shrink-0 ${
                                                                    Number(data.spot_id) === spot.id
                                                                        ? 'bg-primary text-white'
                                                                        : 'bg-chip text-ink-400'
                                                                }`}
                                                            >
                                                                <span className="material-symbols-outlined text-lg">storefront</span>
                                                            </div>
                                                            <div className="min-w-0 flex-1">
                                                                <p className="font-display font-bold text-sm text-ink-900 truncate">
                                                                    {spot.name}
                                                                </p>
                                                                <p className="text-[11px] text-ink-500">
                                                                    {spot.is_promoted ? 'Sudah dipromosikan (Perpanjang/Upgrade)' : 'Belum dipromosikan'}
                                                                </p>
                                                            </div>
                                                            <div
                                                                className={`ml-auto h-5 w-5 rounded-full shrink-0 ${
                                                                    Number(data.spot_id) === spot.id
                                                                        ? 'border-[5px] border-primary'
                                                                        : 'border border-ink-300'
                                                                }`}
                                                            />
                                                        </div>
                                                    ))}
                                                </div>
                                            ) : (
                                                <div className="p-6 bg-red-50 text-red-600 rounded-xl text-sm font-medium text-center">
                                                    Anda belum memiliki toko. Silakan daftarkan toko terlebih dahulu.
                                                </div>
                                            )}
                                        </div>

                                        <div className="lg:col-span-2 bg-surface border border-ink-300 p-5 rounded-2xl h-fit">
                                            <h3 className="font-display text-base font-bold mb-4 text-ink-900">Ringkasan Pesanan</h3>
                                            <div className="flex flex-col gap-2.5 border-b border-ink-200 pb-4 text-xs">
                                                <div className="flex justify-between">
                                                    <span className="text-ink-500">Paket</span>
                                                    <span className="font-bold text-ink-900">
                                                        {selectedPkg.name} · {selectedPkg.period.replace('/', '')}
                                                    </span>
                                                </div>
                                                <div className="flex justify-between">
                                                    <span className="text-ink-500">Toko</span>
                                                    <span className="font-medium text-ink-900 truncate max-w-40">
                                                        {targetSpot?.name || '-'}
                                                    </span>
                                                </div>
                                                <div className="flex justify-between">
                                                    <span className="text-ink-500">Aktivasi</span>
                                                    <span className="font-medium text-ink-900">Setelah Disetujui Admin</span>
                                                </div>
                                            </div>
                                            <div className="pt-4">
                                                <span className="text-ink-500 text-xs">Total Pembayaran</span>
                                                <p className="font-display text-2xl font-bold text-primary mt-0.5">
                                                    {selectedPkg.priceLabel}
                                                </p>
                                            </div>
                                        </div>

                                        <div className="lg:col-span-5 flex justify-between pt-2">
                                            <button
                                                type="button"
                                                onClick={() => setStep(1)}
                                                className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold text-ink-600 bg-surface border border-ink-300 hover:bg-ink-100 cursor-pointer"
                                            >
                                                <span className="material-symbols-outlined text-base">arrow_back</span> Kembali
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => setStep(3)}
                                                disabled={spots.length === 0 || !data.spot_id}
                                                className="flex items-center gap-2 px-6 py-2.5 rounded-xl text-sm font-bold bg-primary text-white hover:bg-primary/90 transition-all shadow-md shadow-primary/20 disabled:opacity-40 cursor-pointer"
                                            >
                                                Lanjut ke Konfirmasi <span className="material-symbols-outlined text-lg">arrow_forward</span>
                                            </button>
                                        </div>
                                    </div>
                                )}

                                {/* Step 3: Manual Payment & Admin Verification */}
                                {step === 3 && (
                                    <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
                                        <div className="lg:col-span-3 bg-surface rounded-2xl border border-ink-300 p-5 space-y-5">
                                            {snapError && (
                                                <div className="rounded-xl bg-red-50 border border-red-200 p-3.5 text-xs text-red-700 font-semibold flex items-start gap-2">
                                                    <span className="material-symbols-outlined text-base shrink-0">error</span>
                                                    <span>{snapError}</span>
                                                </div>
                                            )}

                                            <div className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-xl flex items-start gap-3">
                                                <span className="material-symbols-outlined text-emerald-700 text-xl mt-0.5">
                                                    bolt
                                                </span>
                                                <div className="text-xs text-emerald-950 leading-relaxed">
                                                    <p className="font-extrabold mb-0.5">Pembayaran Otomatis via Midtrans Snap</p>
                                                    <p>
                                                        Promosi toko langsung aktif seketika setelah pembayaran QRIS / Virtual Account / E-Wallet selesai. Jalur manual Admin tersedia di bawah khusus kondisi darurat.
                                                    </p>
                                                </div>
                                            </div>

                                            <div>
                                                <h3 className="font-display text-base font-bold mb-3">Pilih Jalur Pembayaran</h3>
                                                <div className="space-y-2.5">
                                                    {paymentMethods.map((method) => {
                                                        const isSelected = data.payment_method === method.id;
                                                        return (
                                                            <div
                                                                key={method.id}
                                                                onClick={() => setData('payment_method', method.id)}
                                                                className={`flex items-center justify-between p-3.5 rounded-xl cursor-pointer transition-all ${
                                                                    isSelected
                                                                        ? 'border-2 border-primary bg-primary/5'
                                                                        : 'border border-ink-300 hover:bg-ink-100'
                                                                }`}
                                                            >
                                                                <div className="flex items-center gap-3">
                                                                    <div className="p-2 rounded-xl bg-chip">
                                                                        <span className="material-symbols-outlined text-primary text-lg">
                                                                            {method.icon}
                                                                        </span>
                                                                    </div>
                                                                    <div>
                                                                        <div className="flex items-center gap-2 flex-wrap">
                                                                            <p className="font-bold text-xs text-ink-900">{method.name}</p>
                                                                            {!method.isEmergency && (
                                                                                <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-extrabold">
                                                                                    Utama &amp; Instan
                                                                                </span>
                                                                            )}
                                                                        </div>
                                                                        <p className="text-[11px] text-ink-600 font-mono mt-0.5">
                                                                            {method.detail}
                                                                        </p>
                                                                    </div>
                                                                </div>
                                                                <div
                                                                    className={`h-5 w-5 rounded-full ${
                                                                        isSelected
                                                                            ? 'border-[5px] border-primary bg-surface'
                                                                            : 'border border-ink-300'
                                                                    }`}
                                                                />
                                                            </div>
                                                        );
                                                    })}
                                                </div>
                                            </div>

                                            {data.payment_method !== 'Midtrans Snap' && (
                                                <div>
                                                    <label className="block text-xs font-bold text-ink-800 mb-1.5">
                                                        Nama Pengirim / Catatan Konfirmasi untuk Admin (Opsional)
                                                    </label>
                                                    <input
                                                        type="text"
                                                        value={data.sender_note}
                                                        onChange={(e) => setData('sender_note', e.target.value)}
                                                        placeholder="Contoh: a.n. Pak Lumpia - Transfer BCA jam 10:15"
                                                        maxLength={180}
                                                        className="w-full px-3.5 py-2.5 rounded-xl border border-ink-300 bg-background-light/50 focus:bg-white focus:border-primary text-xs text-ink-900 outline-none transition-colors"
                                                    />
                                                </div>
                                            )}
                                        </div>

                                        <div className="lg:col-span-2 bg-surface border border-ink-300 p-5 rounded-2xl h-fit">
                                            <h3 className="font-display text-base font-bold mb-4 text-ink-900">Ringkasan Pengajuan</h3>
                                            <div className="flex flex-col gap-2.5 border-b border-ink-200 pb-4 text-xs">
                                                <div className="flex justify-between">
                                                    <span className="text-ink-500">Paket</span>
                                                    <span className="font-bold text-ink-900">{selectedPkg.name}</span>
                                                </div>
                                                <div className="flex justify-between">
                                                    <span className="text-ink-500">Durasi</span>
                                                    <span className="font-medium text-ink-900">
                                                        {selectedPkg.period.replace('/', '')}
                                                    </span>
                                                </div>
                                                <div className="flex justify-between">
                                                    <span className="text-ink-500">Toko</span>
                                                    <span className="font-medium text-ink-900 truncate max-w-40">
                                                        {targetSpot?.name || '-'}
                                                    </span>
                                                </div>
                                                <div className="flex justify-between">
                                                    <span className="text-ink-500">Jalur</span>
                                                    <span className="font-medium text-ink-900 text-right">
                                                        {activePaymentMethod.name}
                                                    </span>
                                                </div>
                                            </div>
                                            <div className="pt-4 mb-5">
                                                <span className="text-ink-500 text-xs">Total Tagihan</span>
                                                <p className="font-display text-2xl font-bold text-primary mt-0.5">
                                                    {selectedPkg.priceLabel}
                                                </p>
                                            </div>
                                            <button
                                                type="submit"
                                                disabled={processing || snapSubmitting || spots.length === 0}
                                                className="w-full bg-primary hover:bg-primary/90 text-white font-bold py-3.5 rounded-xl transition-all shadow-lg shadow-primary/20 flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer text-sm"
                                            >
                                                <span className="material-symbols-outlined text-lg">
                                                    {data.payment_method === 'Midtrans Snap' ? 'bolt' : 'send'}
                                                </span>
                                                {snapSubmitting || processing
                                                    ? 'Memproses Pembayaran...'
                                                    : data.payment_method === 'Midtrans Snap'
                                                      ? 'Bayar Sekarang via Midtrans'
                                                      : 'Ajukan Manual ke Admin'}
                                            </button>
                                        </div>

                                        <div className="lg:col-span-5 flex justify-start">
                                            <button
                                                type="button"
                                                onClick={() => setStep(2)}
                                                className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold text-ink-600 bg-surface border border-ink-300 hover:bg-ink-100 cursor-pointer"
                                            >
                                                <span className="material-symbols-outlined text-base">arrow_back</span> Kembali
                                            </button>
                                        </div>
                                    </div>
                                )}
                            </form>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
}

Promotion.layout = (page: React.ReactNode) => (
    <MerchantLayout activeNav="promotion" pollOnly={['auth', 'spots']}>
        {page}
    </MerchantLayout>
);
