import { useEffect, useState } from 'react';
import { router } from '@inertiajs/react';

export type PlanKey =
    | 'free'
    | 'food_monthly'
    | 'food_quarterly'
    | 'food_yearly'
    | 'ningrat_monthly'
    | 'juragan_quarterly'
    | 'sultan_yearly';

export interface PlanDetail {
    key: PlanKey;
    name: string;
    durationLabel: string;
    months: number;
    price: number;
    priceFormatted: string;
    badge: string;
    audience: 'all' | 'user' | 'merchant';
    highlights: string[];
}

export const FREE_PLAN: PlanDetail = {
    key: 'free',
    name: 'Paket Gratis',
    durationLabel: 'Selamanya',
    months: 0,
    price: 0,
    priceFormatted: 'Rp 0',
    badge: 'Standar',
    audience: 'all',
    highlights: [
        'Eksplorasi 290+ kuliner & ulasan se-Pulau Jawa',
        'Simpan tempat makan ke daftar Favorit standar',
        'Bantuan CS hingga 3 pesan/hari',
    ],
};

export const USER_MEMBERSHIP_PLANS: Record<'free' | 'food_monthly' | 'food_quarterly' | 'food_yearly', PlanDetail> = {
    free: FREE_PLAN,
    food_monthly: {
        key: 'food_monthly',
        name: 'Paket Pencicip',
        durationLabel: '1 Bulan',
        months: 1,
        price: 12000,
        priceFormatted: 'Rp 12.000',
        badge: 'Hemat • 1 Bulan',
        audience: 'user',
        highlights: [
            'Voucher diskon & bonus warung mitra (langsung balik modal)',
            'Itinerary rute wisata kuliner + Kalkulator tagihan & patungan',
            'Bandingkan 2–3 warung & Folder Koleksi Favorit + Share WA',
        ],
    },
    food_quarterly: {
        key: 'food_quarterly',
        name: 'Paket Pelancong',
        durationLabel: '3 Bulan',
        months: 3,
        price: 29000,
        priceFormatted: 'Rp 29.000',
        badge: 'Populer • 3 Bulan',
        audience: 'user',
        highlights: [
            'Semua fitur Pencicip selama 3 bulan penuh (~Rp 9.600/bln)',
            'Terbuka seluruh voucher rombongan & potongan ongkir oleh-oleh',
            'Lencana Member di tiap ulasan & folder favorit tanpa batas',
        ],
    },
    food_yearly: {
        key: 'food_yearly',
        name: 'Paket Penjelajah Sejati',
        durationLabel: '12 Bulan',
        months: 12,
        price: 89000,
        priceFormatted: 'Rp 89.000',
        badge: 'Terbaik • 12 Bulan',
        audience: 'user',
        highlights: [
            'Akses penuh seluruh fitur kuliner selama 1 tahun (~Rp 7.400/bln)',
            'Terbuka Voucher VIP hingga 30% di warung mitra pilihan',
            'Lencana Penjelajah Sejati & prioritas rekomendasi rute Jawa',
        ],
    },
};

export const MERCHANT_MEMBERSHIP_PLANS: Record<
    'free' | 'ningrat_monthly' | 'juragan_quarterly' | 'sultan_yearly',
    PlanDetail
> = {
    free: FREE_PLAN,
    ningrat_monthly: {
        key: 'ningrat_monthly',
        name: 'Paket Ningrat',
        durationLabel: '1 Bulan',
        months: 1,
        price: 29000,
        priceFormatted: 'Rp 29.000',
        badge: '1 Bulan',
        audience: 'merchant',
        highlights: [
            'Modul SEO Dasar & Kalkulator Skor Halaman Toko',
            'Template dasar iklan WhatsApp & Instagram',
            '2 Voucher Mitra & CS Prioritas 24/7 tanpa batas',
        ],
    },
    juragan_quarterly: {
        key: 'juragan_quarterly',
        name: 'Paket Juragan',
        durationLabel: '3 Bulan',
        months: 3,
        price: 69000,
        priceFormatted: 'Rp 69.000',
        badge: 'Populer • 3 Bulan',
        audience: 'merchant',
        highlights: [
            'Semua fitur Ningrat + Riset Kata Kunci Lokal per Kota',
            '10+ Template Script Reels, TikTok & Paket Bundling',
            'Terbuka seluruh 4 katalog klaim Buah Tangan',
        ],
    },
    sultan_yearly: {
        key: 'sultan_yearly',
        name: 'Paket Sultan',
        durationLabel: '12 Bulan',
        months: 12,
        price: 199000,
        priceFormatted: 'Rp 199.000',
        badge: 'VIP • 12 Bulan',
        audience: 'merchant',
        highlights: [
            'Semua modul Juragan selama 12 bulan penuh',
            'Form Audit Toko & Menu langsung oleh Tim Ahli JAVAFood',
            'Voucher VIP 30% + Diskon Slot Promosi 50%',
        ],
    },
};

export const ALL_MEMBERSHIP_PLANS: Record<PlanKey, PlanDetail> = {
    free: FREE_PLAN,
    food_monthly: USER_MEMBERSHIP_PLANS.food_monthly,
    food_quarterly: USER_MEMBERSHIP_PLANS.food_quarterly,
    food_yearly: USER_MEMBERSHIP_PLANS.food_yearly,
    ningrat_monthly: MERCHANT_MEMBERSHIP_PLANS.ningrat_monthly,
    juragan_quarterly: MERCHANT_MEMBERSHIP_PLANS.juragan_quarterly,
    sultan_yearly: MERCHANT_MEMBERSHIP_PLANS.sultan_yearly,
};

/**
 * Normalize legacy or cross-role plan keys so a regular `user` never receives
 * `merchant` tier naming/checkout options and vice versa.
 */
export function normalizePlanForRole(plan: string | null | undefined, role?: string): PlanKey {
    if (!plan || plan === 'free' || !(plan in ALL_MEMBERSHIP_PLANS)) {
        return 'free';
    }
    const key = plan as PlanKey;
    if (role === 'admin') {
        return key;
    }
    if (role === 'merchant') {
        if (key === 'food_monthly') return 'ningrat_monthly';
        if (key === 'food_quarterly') return 'juragan_quarterly';
        if (key === 'food_yearly') return 'sultan_yearly';
        return key;
    }
    if (key === 'ningrat_monthly') return 'food_monthly';
    if (key === 'juragan_quarterly') return 'food_quarterly';
    if (key === 'sultan_yearly') return 'food_yearly';
    return key;
}

interface MembershipCheckoutModalProps {
    isOpen: boolean;
    onClose: () => void;
    initialPlan: PlanKey;
    isExtension?: boolean;
    userRole?: string;
    audienceRole?: 'user' | 'merchant';
    currentTier?: string;
    currentStreakMonths?: number;
}

export default function MembershipCheckoutModal({
    isOpen,
    onClose,
    initialPlan,
    isExtension = false,
    userRole = 'user',
    audienceRole,
    currentTier = 'free',
    currentStreakMonths = 0,
}: MembershipCheckoutModalProps) {
    const [selectedPlan, setSelectedPlan] = useState<PlanKey>(initialPlan);
    const [paymentMethod, setPaymentMethod] = useState<string>('QRIS Manual JAVAFood');
    const [senderNote, setSenderNote] = useState<string>('');
    const [extendMode, setExtendMode] = useState<boolean>(isExtension);
    const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

    const safeInitialPlan = normalizePlanForRole(initialPlan, userRole);
    const resolvedAudience: 'user' | 'merchant' =
        userRole === 'admin'
            ? audienceRole ||
              (safeInitialPlan.startsWith('ningrat') ||
              safeInitialPlan.startsWith('juragan') ||
              safeInitialPlan.startsWith('sultan')
                  ? 'merchant'
                  : 'user')
            : userRole === 'merchant'
              ? 'merchant'
              : 'user';

    const visiblePlanMap = resolvedAudience === 'merchant' ? MERCHANT_MEMBERSHIP_PLANS : USER_MEMBERSHIP_PLANS;

    useEffect(() => {
        if (isOpen) {
            setSelectedPlan(normalizePlanForRole(initialPlan, userRole));
            setExtendMode(isExtension);
            setPaymentMethod(userRole === 'admin' ? 'Aktivasi Admin' : 'QRIS Manual JAVAFood');
            setSenderNote('');
        }
    }, [isOpen, initialPlan, isExtension, userRole]);

    if (!isOpen) return null;

    const plan = ALL_MEMBERSHIP_PLANS[selectedPlan] || FREE_PLAN;

    const paymentMethods = [
        {
            id: 'QRIS Manual JAVAFood',
            label: 'QRIS Resmi JAVAFood',
            desc: 'GoPay, OVO, DANA, ShopeePay, m-Banking',
            icon: 'qr_code_scanner',
            code: 'NMID: ID102600882910 (a.n. JAVAFood)',
        },
        {
            id: 'Transfer Bank BCA',
            label: 'Transfer Bank BCA',
            desc: 'a.n. JAVAFood Nusantara',
            icon: 'account_balance',
            code: '8801 2994 0221',
        },
        {
            id: 'Transfer Bank Mandiri',
            label: 'Transfer Bank Mandiri',
            desc: 'a.n. JAVAFood Nusantara',
            icon: 'account_balance',
            code: '1360 0812 9940 2',
        },
        {
            id: 'E-Wallet (DANA / GoPay)',
            label: 'E-Wallet (DANA / GoPay)',
            desc: 'a.n. JAVAFood Official',
            icon: 'account_balance_wallet',
            code: '0815-7588-5658',
        },
        ...(userRole === 'admin'
            ? [
                  {
                      id: 'Aktivasi Admin',
                      label: 'Aktivasi Langsung Admin',
                      desc: 'Khusus akun Admin untuk pengujian instan',
                      icon: 'admin_panel_settings',
                      code: 'ADMIN-DIRECT-APPROVE',
                  },
              ]
            : []),
    ];

    const activeMethod = paymentMethods.find((m) => m.id === paymentMethod) || paymentMethods[0];

    const targetMonths =
        selectedPlan === 'free'
            ? 0
            : extendMode && currentTier === 'paid'
              ? currentStreakMonths + plan.months
              : plan.months;

    const handleConfirm = () => {
        setIsSubmitting(true);
        router.post(
            '/membership/subscribe',
            {
                plan: selectedPlan,
                payment_method: selectedPlan === 'free' ? 'Konfirmasi Langsung' : paymentMethod,
                sender_note: selectedPlan === 'free' ? null : senderNote.trim() || null,
                is_extension: extendMode && selectedPlan !== 'free',
            },
            {
                preserveScroll: true,
                onFinish: () => {
                    setIsSubmitting(false);
                    onClose();
                },
            }
        );
    };

    return (
        <div
            className="fixed inset-0 z-100 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 overflow-y-auto"
            onClick={onClose}
        >
            <div
                className="bg-surface rounded-3xl max-w-2xl w-full border border-ink-300 shadow-2xl overflow-hidden my-8"
                onClick={(e) => e.stopPropagation()}
            >
                {/* Modal Header */}
                <div className="bg-linear-to-r from-primary to-emerald-800 px-6 py-5 text-white flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center">
                            <span className="material-symbols-outlined text-amber-300">
                                {selectedPlan === 'free' ? 'tune' : 'payments'}
                            </span>
                        </div>
                        <div>
                            <h3 className="text-lg font-black tracking-tight">
                                {selectedPlan === 'free'
                                    ? 'Konfirmasi Perubahan Status Paket'
                                    : extendMode
                                      ? 'Pengajuan Perpanjangan Membership'
                                      : resolvedAudience === 'user'
                                        ? 'Pengajuan Membership Penikmat Kuliner'
                                        : 'Pengajuan Membership Mitra Warung'}
                            </h3>
                            <p className="text-xs text-white/85">
                                {selectedPlan === 'free'
                                    ? 'Ubah kembali status akun ke Paket Gratis.'
                                    : 'Diverifikasi & diaktifkan langsung oleh Admin JAVAFood tanpa payment gateway eksternal.'}
                            </p>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition cursor-pointer"
                    >
                        <span className="material-symbols-outlined text-lg">close</span>
                    </button>
                </div>

                <div className="p-6 space-y-6 max-h-[80vh] overflow-y-auto">
                    {/* Plan Switcher Tabs */}
                    <div>
                        <label className="block text-xs font-extrabold uppercase tracking-wider text-ink-600 mb-2.5">
                            Pilih Paket ({resolvedAudience === 'merchant' ? 'Mitra Warung' : 'Penikmat Kuliner'})
                        </label>
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                            {(Object.keys(visiblePlanMap) as PlanKey[]).map((key) => {
                                const item = ALL_MEMBERSHIP_PLANS[key];
                                const isSelected = selectedPlan === key;
                                return (
                                    <button
                                        key={key}
                                        type="button"
                                        onClick={() => {
                                            setSelectedPlan(key);
                                            if (key === 'free') setExtendMode(false);
                                        }}
                                        className={`text-left p-3 rounded-2xl border-2 transition-all cursor-pointer ${
                                            isSelected
                                                ? 'border-primary bg-primary/5 shadow-xs'
                                                : 'border-ink-200 hover:border-primary/40 bg-white'
                                        }`}
                                    >
                                        <div className="flex items-center justify-between mb-1">
                                            <span className="text-[10px] font-bold uppercase tracking-wider text-primary">
                                                {item.durationLabel}
                                            </span>
                                            {isSelected && (
                                                <span className="material-symbols-outlined text-primary text-sm">
                                                    check_circle
                                                </span>
                                            )}
                                        </div>
                                        <p className="font-extrabold text-xs text-ink-900">{item.name}</p>
                                        <p className="text-xs font-black text-primary mt-0.5">{item.priceFormatted}</p>
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    {/* Selected Plan Summary */}
                    <div className="bg-background-light/70 rounded-2xl p-4 border border-ink-200">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-ink-200">
                            <div>
                                <span className="inline-block text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-primary/10 text-primary mb-1">
                                    {plan.badge}
                                </span>
                                <h4 className="text-base font-black text-ink-900">{plan.name}</h4>
                            </div>
                            <div className="sm:text-right">
                                <p className="text-xl font-black text-primary">{plan.priceFormatted}</p>
                                <p className="text-[11px] text-ink-600">
                                    Durasi aktif setelah disetujui Admin: <strong>{targetMonths} Bulan</strong>
                                </p>
                            </div>
                        </div>

                        <ul className="mt-3 space-y-1.5 text-xs text-ink-700">
                            {plan.highlights.map((h, i) => (
                                <li key={i} className="flex items-center gap-2">
                                    <span className="material-symbols-outlined text-emerald-600 text-sm">check_circle</span>
                                    <span>{h}</span>
                                </li>
                            ))}
                        </ul>

                        {currentTier === 'paid' && selectedPlan !== 'free' && (
                            <div className="mt-3 pt-3 border-t border-ink-200 flex items-center justify-between gap-3 flex-wrap">
                                <span className="text-xs text-ink-600">
                                    Mode pembaruan durasi ({currentStreakMonths} bln saat ini):
                                </span>
                                <div className="flex items-center gap-1.5 bg-white p-1 rounded-xl border border-ink-200">
                                    <button
                                        type="button"
                                        onClick={() => setExtendMode(false)}
                                        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition cursor-pointer ${
                                            !extendMode ? 'bg-primary text-white' : 'text-ink-600'
                                        }`}
                                    >
                                        Setel {plan.months} Bln
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setExtendMode(true)}
                                        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition cursor-pointer ${
                                            extendMode ? 'bg-primary text-white' : 'text-ink-600'
                                        }`}
                                    >
                                        Tambah (+{plan.months} Bln)
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Payment Method Selection (Only for Paid Plans) */}
                    {selectedPlan !== 'free' ? (
                        <div className="space-y-4">
                            <div>
                                <label className="block text-xs font-extrabold uppercase tracking-wider text-ink-600 mb-2.5">
                                    Pilih Jalur Pembayaran Manual
                                </label>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                                    {paymentMethods.map((method) => {
                                        const isSelected = paymentMethod === method.id;
                                        return (
                                            <button
                                                key={method.id}
                                                type="button"
                                                onClick={() => setPaymentMethod(method.id)}
                                                className={`flex items-start gap-3 p-3 rounded-2xl border-2 text-left transition-all cursor-pointer ${
                                                    isSelected
                                                        ? 'border-primary bg-primary/5'
                                                        : 'border-ink-200 hover:border-primary/40 bg-white'
                                                }`}
                                            >
                                                <span className="material-symbols-outlined text-primary text-xl mt-0.5">
                                                    {method.icon}
                                                </span>
                                                <div className="flex-1 min-w-0">
                                                    <p className="text-xs font-extrabold text-ink-900">
                                                        {method.label}
                                                    </p>
                                                    <p className="text-[11px] text-ink-500 truncate">
                                                        {method.desc}
                                                    </p>
                                                </div>
                                                {isSelected && (
                                                    <span className="material-symbols-outlined text-primary text-base">
                                                        radio_button_checked
                                                    </span>
                                                )}
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>

                            {/* Payment Instruction Box */}
                            <div className="bg-amber-50/85 border border-amber-300 rounded-2xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                                <div className="space-y-1">
                                    <p className="text-[11px] font-bold uppercase tracking-wider text-amber-900">
                                        Tujuan Pembayaran ({activeMethod.label})
                                    </p>
                                    <p className="font-mono text-base font-black text-amber-950 tracking-wider">
                                        {activeMethod.code}
                                    </p>
                                    <p className="text-xs text-amber-900 leading-relaxed">
                                        Setelah mengajukan, Admin JAVAFood akan memverifikasi dan mengaktifkan paket Anda. Tanda terima resmi otomatis masuk ke <strong>Notifikasi</strong>.
                                    </p>
                                </div>
                                <div className="bg-white px-4 py-2.5 rounded-xl border border-amber-200 text-right shrink-0">
                                    <span className="text-[10px] font-bold uppercase text-ink-500 block">
                                        Nominal
                                    </span>
                                    <span className="text-base font-black text-primary">{plan.priceFormatted}</span>
                                </div>
                            </div>

                            {/* Sender Note Input */}
                            {paymentMethod !== 'Aktivasi Admin' && (
                                <div>
                                    <label className="block text-xs font-bold text-ink-700 mb-1.5">
                                        Nama Pengirim / Catatan Konfirmasi (Opsional)
                                    </label>
                                    <input
                                        type="text"
                                        value={senderNote}
                                        onChange={(e) => setSenderNote(e.target.value)}
                                        placeholder="Contoh: a.n. Budi Santoso - Transfer BCA"
                                        maxLength={180}
                                        className="w-full px-4 py-2.5 rounded-xl border border-ink-300 bg-white text-xs sm:text-sm text-ink-900 outline-none focus:border-primary"
                                    />
                                </div>
                            )}
                        </div>
                    ) : (
                        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 flex items-start gap-3">
                            <span className="material-symbols-outlined text-amber-700 mt-0.5">info</span>
                            <div className="text-xs text-amber-900 space-y-1">
                                <p className="font-bold">Konfirmasi Beralih ke Paket Gratis</p>
                                <p>
                                    Status Membership berbayar Anda akan dihentikan dan masa aktif direset ke 0 bulan. Anda tetap dapat mengajukan paket kapan saja.
                                </p>
                            </div>
                        </div>
                    )}
                </div>

                {/* Modal Footer */}
                <div className="px-6 py-4 bg-background-light/60 border-t border-ink-200 flex flex-col sm:flex-row items-center justify-between gap-3">
                    <button
                        type="button"
                        onClick={onClose}
                        disabled={isSubmitting}
                        className="w-full sm:w-auto px-5 py-2.5 rounded-xl border border-ink-300 bg-white text-ink-800 text-xs font-bold hover:bg-ink-100 transition cursor-pointer"
                    >
                        Batal
                    </button>
                    <button
                        type="button"
                        onClick={handleConfirm}
                        disabled={isSubmitting}
                        className="w-full sm:w-auto px-6 py-3 rounded-xl bg-primary text-white text-xs font-black hover:bg-primary/90 transition shadow-md flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
                    >
                        <span className="material-symbols-outlined text-base">
                            {selectedPlan === 'free' ? 'check_circle' : 'send'}
                        </span>
                        {isSubmitting
                            ? 'Mengirim Pengajuan...'
                            : selectedPlan === 'free'
                              ? 'Ya, Konfirmasi ke Paket Gratis'
                              : paymentMethod === 'Aktivasi Admin'
                                ? `Aktifkan Langsung (${plan.priceFormatted})`
                                : `Ajukan Pembayaran ke Admin (${plan.priceFormatted})`}
                    </button>
                </div>
            </div>
        </div>
    );
}
