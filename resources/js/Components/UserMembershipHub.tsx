import { useMemo, useState } from 'react';
import { Link } from '@inertiajs/react';
import { PlanKey } from '@/Components/MembershipCheckoutModal';
import { getCategoryFallbackImage } from '@/Components/SpotCard';

export interface CatalogSpotItem {
    id: number;
    name: string;
    address: string;
    price: number;
    is_promoted: boolean;
    category: string;
    tags: string[];
    average_rating: number;
    review_count: number;
    imageUrl: string | null;
    menu_items: { name: string; price: number; badge?: string | null }[];
}

interface UserMembershipHubProps {
    isUnlocked: boolean;
    accessLevel: 0 | 1 | 2 | 3;
    isAdmin: boolean;
    catalogSpots: CatalogSpotItem[];
    onSubscribe: (plan: PlanKey, isExt?: boolean) => void;
}

const USER_VOUCHERS = [
    {
        id: 'uv-1',
        code: 'CICIP12',
        minLevel: 1 as const,
        tierName: 'Pencicip',
        title: 'Potongan Makan Pertama Rp 12.000',
        discountLabel: 'Hemat Rp 12.000',
        validFor: 'Berlaku di seluruh warung mitra bertanda ★ Pilihan Jawa',
        terms: 'Min. transaksi Rp 35.000. Langsung balik modal biaya langganan bulan ini!',
    },
    {
        id: 'uv-2',
        code: 'MINUMGRATIS',
        minLevel: 1 as const,
        tierName: 'Pencicip',
        title: 'Gratis Es Teh / Wedang Hangat',
        discountLabel: 'Gratis Minuman',
        validFor: 'Pembelian minimal 1 porsi menu utama di mitra JAVAFood',
        terms: 'Tunjukkan kode ini saat memesan di kasir warung.',
    },
    {
        id: 'uv-3',
        code: 'PELANCONG20',
        minLevel: 2 as const,
        tierName: 'Pelancong',
        title: 'Diskon Makan Rombongan & Keluarga 20%',
        discountLabel: 'Potongan 20%',
        validFor: 'Transaksi bersama teman atau keluarga di resto & depot mitra',
        terms: 'Maksimal potongan Rp 40.000 selama masa aktif Pelancong.',
    },
    {
        id: 'uv-4',
        code: 'OLEHOLEH25',
        minLevel: 2 as const,
        tierName: 'Pelancong',
        title: 'Potongan Rp 25.000 Paket Oleh-Oleh',
        discountLabel: 'Hemat Rp 25.000',
        validFor: 'Pembelian lumpia, bandeng presto, jenang, & bakpia mitra',
        terms: 'Berlaku untuk pembelian minimal Rp 100.000.',
    },
    {
        id: 'uv-5',
        code: 'SEJATIVIP30',
        minLevel: 3 as const,
        tierName: 'Penjelajah Sejati',
        title: 'Voucher Sultan Kuliner Diskon VIP 30%',
        discountLabel: 'Potongan 30%',
        validFor: 'Semua mitra kuliner & restoran kolonial bertanda Pilihan Jawa',
        terms: 'Maksimal potongan Rp 85.000 per kunjungan tanpa batas klaim bulanan.',
    },
];

const CULINARY_ITINERARIES = [
    {
        id: 'semarang-1d',
        city: 'Semarang',
        title: 'Rute 1 Hari Kuliner Legendaris Semarang',
        budgetPerPerson: 'Rp 115.000 / orang',
        summary: 'Dari sarapan soto kuah bening sampai jajanan pecinan malam hari dalam radius 5 km.',
        stops: [
            { time: '07.30 — Sarapan', place: 'Soto Bangkong', menu: 'Soto ayam kampung + sate kerang + perkedel', est: 'Rp 28.000', search: 'Soto Bangkong' },
            { time: '12.30 — Makan Siang', place: 'Mie Kopyok Pak Dhuwur', menu: 'Mie kopyok komplet tauge & karak', est: 'Rp 18.000', search: 'Mie Kopyok' },
            { time: '16.00 — Camilan Sore', place: 'Lumpia Gang Lombok', menu: 'Lumpia rebung goreng/basah + es teh', est: 'Rp 24.000', search: 'Lumpia Gang Lombok' },
            { time: '19.30 — Makan Malam', place: 'Toko Oen Semarang', menu: 'Bistik lidah / es krim klasik kolonial', est: 'Rp 45.000', search: 'Toko Oen' },
        ],
    },
    {
        id: 'jogja-solo',
        city: 'Yogyakarta & Solo',
        title: 'Rute Cita Rasa Keraton Mataram',
        budgetPerPerson: 'Rp 105.000 / orang',
        summary: 'Kombinasi manis legitim gudeg, gurih tengkleng, dan hangatnya bakmi arang.',
        stops: [
            { time: '08.00 — Sarapan', place: 'Nasi Liwet Solo', menu: 'Nasi liwet areh suwir ayam & telur', est: 'Rp 22.000', search: 'Nasi Liwet' },
            { time: '12.30 — Makan Siang', place: 'Tengkleng & Sate Kambing Solo', menu: 'Tengkleng kuah rempah + nasi hangat', est: 'Rp 38.000', search: 'Tengkleng' },
            { time: '16.30 — Oleh-Oleh', place: 'Serabi Notosuman Solo', menu: 'Serabi original & cokelat hangat', est: 'Rp 18.000', search: 'Serabi' },
            { time: '20.00 — Makan Malam', place: 'Gudeg & Bakmi Godhog Jawa', menu: 'Bakmi godhog arang + wedang jahe', est: 'Rp 27.000', search: 'Gudeg' },
        ],
    },
    {
        id: 'pantura',
        city: 'Cirebon – Tegal – Pekalongan',
        title: 'Rute Lintas Pantura Jawa',
        budgetPerPerson: 'Rp 110.000 / orang',
        summary: 'Favorit pemudik dan pelancong jalur utara: empal gentong, sate muda Tegal, & nasi megono.',
        stops: [
            { time: '08.00 — Pagi Cirebon', place: 'Empal Gentong Krucuk', menu: 'Empal gentong daging & lontong', est: 'Rp 30.000', search: 'Empal Gentong' },
            { time: '12.30 — Siang Tegal', place: 'Sate Kambing Muda Tegal', menu: 'Sate batibul empuk 10 tusuk + kecap rawit', est: 'Rp 42.000', search: 'Sate' },
            { time: '17.30 — Sore Pekalongan', place: 'Nasi Megono & Soto Tauto', menu: 'Nasi megono daun nangka + mendoan lebar', est: 'Rp 20.000', search: 'Megono' },
            { time: '20.30 — Penutup', place: 'Garang Asem Sari Rasa', menu: 'Garang asem ayam daun pisang', est: 'Rp 18.000', search: 'Garang Asem' },
        ],
    },
];

type UserTabKey = 'vouchers' | 'itinerary' | 'calculator' | 'compare' | 'folders';

export default function UserMembershipHub({
    isUnlocked,
    accessLevel,
    isAdmin,
    catalogSpots,
    onSubscribe,
}: UserMembershipHubProps) {
    const [activeTab, setActiveTab] = useState<UserTabKey>('vouchers');
    const [copiedCode, setCopiedCode] = useState<string | null>(null);

    // Tab 3: Bill & Split-Bill Calculator state
    const spotsWithMenuFirst = useMemo(() => {
        return [...catalogSpots].sort((a, b) => (b.menu_items?.length || 0) - (a.menu_items?.length || 0));
    }, [catalogSpots]);

    const [calcSpotId, setCalcSpotId] = useState<number>(() => spotsWithMenuFirst[0]?.id || 0);
    const [calcSearch, setCalcSearch] = useState('');
    const [peopleCount, setPeopleCount] = useState(2);
    const [qtyMap, setQtyMap] = useState<Record<string, number>>({});
    const [copiedCalcText, setCopiedCalcText] = useState(false);

    // Tab 4: Head-to-Head Comparison state
    const [compareIds, setCompareIds] = useState<number[]>(() =>
        catalogSpots.slice(0, 2).map((s) => s.id)
    );
    const [compareSearch, setCompareSearch] = useState('');

    const filteredCalcSpots = useMemo(() => {
        const q = calcSearch.trim().toLowerCase();
        if (!q) return spotsWithMenuFirst.slice(0, 40);
        return spotsWithMenuFirst
            .filter((s) => s.name.toLowerCase().includes(q) || s.address.toLowerCase().includes(q))
            .slice(0, 40);
    }, [spotsWithMenuFirst, calcSearch]);

    const selectedCalcSpot = useMemo(
        () => spotsWithMenuFirst.find((s) => s.id === calcSpotId) || spotsWithMenuFirst[0] || null,
        [spotsWithMenuFirst, calcSpotId]
    );

    const calcMenuLines = useMemo(() => {
        if (!selectedCalcSpot) return [];
        if (selectedCalcSpot.menu_items && selectedCalcSpot.menu_items.length > 0) {
            return selectedCalcSpot.menu_items;
        }
        const base = Math.max(12000, Number(selectedCalcSpot.price) || 25000);
        return [
            { name: `${selectedCalcSpot.category} Porsi Reguler`, price: base, badge: 'Favorit' },
            { name: `${selectedCalcSpot.category} Porsi Komplit / Spesial`, price: Math.round(base * 1.35), badge: 'Andalan' },
            { name: 'Lauk Pendamping / Gorengen', price: Math.round(base * 0.3), badge: null },
            { name: 'Es Teh / Wedang Hangat', price: 6000, badge: 'Minuman' },
        ];
    }, [selectedCalcSpot]);

    const totalEstimate = useMemo(() => {
        return calcMenuLines.reduce((sum, item) => sum + (qtyMap[item.name] || 0) * Number(item.price), 0);
    }, [calcMenuLines, qtyMap]);

    const perPersonEstimate = Math.ceil(totalEstimate / Math.max(1, peopleCount));

    const handleCopy = (value: string, id: string) => {
        navigator.clipboard?.writeText(value);
        setCopiedCode(id);
        setTimeout(() => setCopiedCode((prev) => (prev === id ? null : prev)), 2000);
    };

    const adjustQty = (name: string, delta: number) => {
        setQtyMap((prev) => ({
            ...prev,
            [name]: Math.max(0, (prev[name] || 0) + delta),
        }));
    };

    const handleCopyCalcShare = () => {
        if (!selectedCalcSpot || totalEstimate <= 0) return;
        const lines = calcMenuLines
            .filter((m) => (qtyMap[m.name] || 0) > 0)
            .map((m) => `• ${qtyMap[m.name]}x ${m.name} = Rp ${((qtyMap[m.name] || 0) * m.price).toLocaleString('id-ID')}`);
        const text =
            `🍽️ Rencana Kuliner: ${selectedCalcSpot.name}\n` +
            `📍 ${selectedCalcSpot.address}\n\n` +
            lines.join('\n') +
            `\n\n💰 Total Estimasi: Rp ${totalEstimate.toLocaleString('id-ID')}` +
            `\n👥 Patungan ${peopleCount} orang: ~Rp ${perPersonEstimate.toLocaleString('id-ID')}/orang` +
            `\n\nDihitung lewat JAVAFood`;
        navigator.clipboard?.writeText(text);
        setCopiedCalcText(true);
        setTimeout(() => setCopiedCalcText(false), 2500);
    };

    const comparedSpots = useMemo(
        () => compareIds.map((id) => catalogSpots.find((s) => s.id === id)).filter(Boolean) as CatalogSpotItem[],
        [compareIds, catalogSpots]
    );

    const toggleCompareSpot = (spotId: number) => {
        setCompareIds((prev) => {
            if (prev.includes(spotId)) {
                return prev.filter((id) => id !== spotId);
            }
            if (prev.length >= 3) {
                return [...prev.slice(1), spotId];
            }
            return [...prev, spotId];
        });
    };

    const tabItems: { id: UserTabKey; icon: string; label: string; sub: string; badge: string }[] = [
        { id: 'vouchers', icon: 'confirmation_number', label: '1. Voucher Mitra', sub: 'Langsung balik modal', badge: `${USER_VOUCHERS.length} Kode` },
        { id: 'itinerary', icon: 'route', label: '2. Rute Kuliner', sub: 'Itinerary Jawa & budget', badge: `${CULINARY_ITINERARIES.length} Rute` },
        { id: 'calculator', icon: 'calculate', label: '3. Hitung Tagihan', sub: 'Simulasi menu & patungan', badge: 'Interaktif' },
        { id: 'compare', icon: 'compare_arrows', label: '4. Bandingkan Warung', sub: 'Sandingkan 2–3 tempat', badge: 'Compare' },
        { id: 'folders', icon: 'folder_special', label: '5. Folder Favorit', sub: 'Wishlist rapi & share', badge: 'Koleksi' },
    ];

    const effectiveLevel = isAdmin ? 3 : accessLevel;

    return (
        <section id="ruang-konten-member" className="bg-surface rounded-3xl border border-ink-300 p-5 sm:p-8 shadow-sm">
            {/* Header Status */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-ink-200 mb-6">
                <div>
                    <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs font-extrabold uppercase tracking-wider text-primary">
                            {isAdmin
                                ? 'Hak Akses Penuh Admin (Semua Fitur Terbuka)'
                                : isUnlocked
                                  ? 'Ruang Member Penikmat Kuliner Aktif'
                                  : 'Preview Ruang Penikmat Kuliner'}
                        </span>
                        <span
                            className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold ${
                                effectiveLevel >= 3
                                    ? 'bg-amber-900 text-amber-100'
                                    : effectiveLevel === 2
                                      ? 'bg-emerald-100 text-emerald-800'
                                      : effectiveLevel === 1
                                        ? 'bg-amber-100 text-amber-900'
                                        : 'bg-ink-200 text-ink-700'
                            }`}
                        >
                            {isAdmin
                                ? 'Admin 100% Unlocked'
                                : effectiveLevel === 3
                                  ? 'Penjelajah Sejati (12 Bln)'
                                  : effectiveLevel === 2
                                    ? 'Pelancong (3 Bln)'
                                    : effectiveLevel === 1
                                      ? 'Pencicip (1 Bln)'
                                      : 'Mode Preview (Terkunci)'}
                        </span>
                    </div>
                    <h2 className="font-display text-2xl font-extrabold text-ink-900 mt-1">
                        Fitur Instan Hemat &amp; Rencana Kulineran
                    </h2>
                </div>

                {!isAdmin && !isUnlocked && (
                    <button
                        type="button"
                        onClick={() => onSubscribe('food_monthly', false)}
                        className="px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-extrabold text-xs flex items-center gap-1.5 shadow-sm shrink-0 cursor-pointer"
                    >
                        <span className="material-symbols-outlined text-base">lock_open</span>
                        <span>Buka Semua Fitur (Mulai Rp 12.000/bln)</span>
                    </button>
                )}
            </div>

            {/* 5-Tab Bar */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5 pb-5">
                {tabItems.map((tab) => {
                    const isActive = activeTab === tab.id;
                    return (
                        <button
                            key={tab.id}
                            type="button"
                            onClick={() => setActiveTab(tab.id)}
                            className={`text-left p-3.5 rounded-2xl border-2 transition-all cursor-pointer flex flex-col justify-between ${
                                isActive
                                    ? 'border-primary bg-primary text-white shadow-md ring-4 ring-primary/15'
                                    : 'border-ink-300 bg-surface text-ink-800 hover:border-primary/50'
                            }`}
                        >
                            <div className="flex items-center justify-between gap-2 mb-1.5">
                                <span
                                    className={`material-symbols-outlined text-xl ${
                                        isActive ? 'text-amber-300 fill-icon' : 'text-primary'
                                    }`}
                                >
                                    {tab.icon}
                                </span>
                                <span
                                    className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                                        isActive
                                            ? 'bg-amber-300 text-amber-950'
                                            : 'bg-background-light border border-ink-300 text-ink-800'
                                    }`}
                                >
                                    {isActive ? 'Aktif' : tab.badge}
                                </span>
                            </div>
                            <div>
                                <p className="font-extrabold text-xs leading-snug">{tab.label}</p>
                                <p className={`text-[10.5px] mt-0.5 ${isActive ? 'text-white/90' : 'text-ink-600'}`}>
                                    {tab.sub}
                                </p>
                            </div>
                        </button>
                    );
                })}
            </div>

            {/* TAB 1: VOUCHER MITRA */}
            {activeTab === 'vouchers' && (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {USER_VOUCHERS.map((v) => {
                        const unlocked = isAdmin || (isUnlocked && effectiveLevel >= v.minLevel);
                        return (
                            <div
                                key={v.id}
                                className={`rounded-3xl border p-5 flex flex-col justify-between gap-4 ${
                                    unlocked
                                        ? 'border-ink-300 bg-background-light/50'
                                        : 'border-dashed border-ink-300 bg-ink-100/50 opacity-85'
                                }`}
                            >
                                <div>
                                    <div className="flex items-center justify-between gap-2 mb-2.5">
                                        <span className="px-2.5 py-0.5 rounded-full bg-primary/10 text-primary text-[10.5px] font-extrabold">
                                            {v.tierName}
                                        </span>
                                        <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10.5px] font-extrabold">
                                            {v.discountLabel}
                                        </span>
                                    </div>
                                    <h3 className="font-display font-extrabold text-sm sm:text-base text-ink-900">
                                        {v.title}
                                    </h3>
                                    <p className="text-xs text-ink-600 mt-1 leading-relaxed">{v.validFor}</p>
                                    <p className="text-[11px] text-ink-500 mt-2 italic">{v.terms}</p>
                                </div>

                                <div className="pt-3 border-t border-ink-200">
                                    {unlocked ? (
                                        <div className="flex items-center justify-between gap-2 p-2 rounded-xl bg-white border border-ink-300">
                                            <code className="font-mono text-sm font-black text-primary tracking-wider pl-1">
                                                {v.code}
                                            </code>
                                            <button
                                                type="button"
                                                onClick={() => handleCopy(v.code, v.id)}
                                                className="px-3 py-1.5 rounded-lg bg-ink-900 hover:bg-primary text-white text-[11px] font-bold transition-colors cursor-pointer"
                                            >
                                                {copiedCode === v.id ? 'Tersalin ✓' : 'Salin Kode'}
                                            </button>
                                        </div>
                                    ) : (
                                        <button
                                            type="button"
                                            onClick={() =>
                                                onSubscribe(
                                                    v.minLevel === 1
                                                        ? 'food_monthly'
                                                        : v.minLevel === 2
                                                          ? 'food_quarterly'
                                                          : 'food_yearly',
                                                    false
                                                )
                                            }
                                            className="w-full py-2.5 rounded-xl bg-amber-100 hover:bg-amber-200 text-amber-950 text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer"
                                        >
                                            <span className="material-symbols-outlined text-sm">lock</span>
                                            <span>Buka di Paket {v.tierName}</span>
                                        </button>
                                    )}
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}

            {/* TAB 2: ITINERARY & RUTE KULINER */}
            {activeTab === 'itinerary' && (
                <div className="space-y-5">
                    {!isUnlocked && !isAdmin && (
                        <div className="p-4 rounded-2xl bg-amber-50 border border-amber-300 flex flex-wrap items-center justify-between gap-3">
                            <p className="text-xs font-bold text-amber-950">
                                Aktifkan paket mulai <strong>Rp 12.000/bulan</strong> untuk membuka penuh tautan peta &amp; rincian semua rute kuliner se-Jawa.
                            </p>
                            <button
                                type="button"
                                onClick={() => onSubscribe('food_monthly', false)}
                                className="px-4 py-2 rounded-xl bg-primary text-white text-xs font-extrabold cursor-pointer"
                            >
                                Aktifkan Sekarang
                            </button>
                        </div>
                    )}

                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
                        {CULINARY_ITINERARIES.map((route) => (
                            <div
                                key={route.id}
                                className="rounded-3xl border border-ink-300 bg-background-light/50 p-5 flex flex-col justify-between gap-4"
                            >
                                <div>
                                    <div className="flex items-center justify-between gap-2 mb-2">
                                        <span className="px-2.5 py-0.5 rounded-full bg-pastel-peach text-pastel-peach-ink text-[10.5px] font-extrabold">
                                            {route.city}
                                        </span>
                                        <span className="text-xs font-extrabold text-primary">{route.budgetPerPerson}</span>
                                    </div>
                                    <h3 className="font-display font-extrabold text-base text-ink-900">{route.title}</h3>
                                    <p className="text-xs text-ink-600 mt-1 mb-4 leading-relaxed">{route.summary}</p>

                                    <div className="space-y-2.5">
                                        {route.stops.map((st, idx) => (
                                            <div
                                                key={idx}
                                                className="p-3 rounded-2xl bg-surface border border-ink-200 text-xs"
                                            >
                                                <div className="flex items-center justify-between gap-2">
                                                    <span className="text-[10.5px] font-extrabold text-primary">
                                                        {st.time}
                                                    </span>
                                                    <span className="font-bold text-ink-700 tabular-nums">{st.est}</span>
                                                </div>
                                                <p className="font-bold text-ink-900 mt-0.5">{st.place}</p>
                                                <p className="text-[11px] text-ink-500 mt-0.5">{st.menu}</p>
                                                {(isUnlocked || isAdmin) && (
                                                    <Link
                                                        href={`/jelajah?search=${encodeURIComponent(st.search)}`}
                                                        className="inline-flex items-center gap-1 text-[11px] font-extrabold text-primary hover:underline mt-1.5"
                                                    >
                                                        <span>Lihat Titik di Peta</span>
                                                        <span className="material-symbols-outlined text-[13px]">arrow_forward</span>
                                                    </Link>
                                                )}
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* TAB 3: KALKULATOR SIMULASI TAGIHAN & PATUNGAN */}
            {activeTab === 'calculator' && (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                    <div className="lg:col-span-7 space-y-4">
                        <div className="p-4 rounded-2xl bg-background-light border border-ink-300 space-y-3">
                            <label className="block text-xs font-extrabold uppercase tracking-wider text-ink-600">
                                1. Cari &amp; Pilih Tempat Makan
                            </label>
                            <input
                                type="text"
                                value={calcSearch}
                                onChange={(e) => setCalcSearch(e.target.value)}
                                placeholder="Ketik nama warung atau kota (misal: Soto, Gudeg, Semarang)..."
                                className="w-full px-3.5 py-2.5 rounded-xl border border-ink-300 bg-white text-xs sm:text-sm outline-none focus:border-primary"
                            />
                            <select
                                aria-label="Pilih warung untuk simulasi tagihan"
                                value={selectedCalcSpot?.id || ''}
                                onChange={(e) => {
                                    setCalcSpotId(Number(e.target.value));
                                    setQtyMap({});
                                }}
                                className="w-full px-3.5 py-2.5 rounded-xl border border-ink-300 bg-white text-xs sm:text-sm font-bold text-ink-900 outline-none focus:border-primary"
                            >
                                {filteredCalcSpots.map((spot) => (
                                    <option key={spot.id} value={spot.id}>
                                        {spot.name} ({spot.category} · Mulai Rp {Math.round(spot.price / 1000)}rb)
                                    </option>
                                ))}
                            </select>
                        </div>

                        {/* Menu Item Picker */}
                        <div className="p-4 rounded-2xl bg-background-light border border-ink-300 space-y-2.5">
                            <div className="flex items-center justify-between gap-2">
                                <p className="text-xs font-extrabold uppercase tracking-wider text-ink-600">
                                    2. Pilih Perkiraan Pesanan
                                </p>
                                {totalEstimate > 0 && (
                                    <button
                                        type="button"
                                        onClick={() => setQtyMap({})}
                                        className="text-xs font-bold text-red-600 hover:underline cursor-pointer"
                                    >
                                        Reset Porsi
                                    </button>
                                )}
                            </div>

                            {calcMenuLines.map((item) => {
                                const qty = qtyMap[item.name] || 0;
                                return (
                                    <div
                                        key={item.name}
                                        className="flex items-center justify-between gap-3 p-3 rounded-xl bg-white border border-ink-200"
                                    >
                                        <div className="min-w-0">
                                            <div className="flex items-center gap-2">
                                                <p className="font-bold text-xs sm:text-sm text-ink-900 truncate">
                                                    {item.name}
                                                </p>
                                                {item.badge && (
                                                    <span className="px-2 py-0.5 rounded-full bg-pastel-peach text-pastel-peach-ink text-[10px] font-extrabold">
                                                        {item.badge}
                                                    </span>
                                                )}
                                            </div>
                                            <p className="text-xs font-extrabold text-primary tabular-nums mt-0.5">
                                                Rp {Number(item.price).toLocaleString('id-ID')}
                                            </p>
                                        </div>

                                        <div className="flex items-center gap-2 shrink-0">
                                            <button
                                                type="button"
                                                onClick={() => adjustQty(item.name, -1)}
                                                className="w-8 h-8 rounded-full border border-ink-300 bg-background-light hover:bg-ink-200 text-ink-800 font-bold flex items-center justify-center cursor-pointer"
                                            >
                                                -
                                            </button>
                                            <span className="w-6 text-center text-xs sm:text-sm font-extrabold tabular-nums">
                                                {qty}
                                            </span>
                                            <button
                                                type="button"
                                                onClick={() => adjustQty(item.name, 1)}
                                                className="w-8 h-8 rounded-full bg-primary hover:bg-primary/90 text-white font-bold flex items-center justify-center cursor-pointer"
                                            >
                                                +
                                            </button>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>

                    {/* Right Output Summary */}
                    <div className="lg:col-span-5">
                        <div className="rounded-3xl bg-ink-900 text-white p-6 space-y-5 sticky top-24">
                            <div>
                                <span className="text-[11px] font-extrabold uppercase tracking-wider text-amber-300">
                                    Simulasi Tagihan &amp; Patungan
                                </span>
                                <h3 className="font-display text-lg font-extrabold mt-1">
                                    {selectedCalcSpot?.name || 'Pilih Tempat Makan'}
                                </h3>
                                <p className="text-xs text-white/70 truncate mt-0.5">{selectedCalcSpot?.address}</p>
                            </div>

                            <div className="p-4 rounded-2xl bg-white/10 space-y-3">
                                <div className="flex items-center justify-between">
                                    <span className="text-xs text-white/80">Total Estimasi Bill</span>
                                    <span className="text-2xl font-black text-amber-300 tabular-nums">
                                        Rp {totalEstimate.toLocaleString('id-ID')}
                                    </span>
                                </div>

                                <div className="pt-3 border-t border-white/15 flex items-center justify-between gap-3">
                                    <span className="text-xs font-bold">Jumlah Orang Patungan:</span>
                                    <div className="flex items-center gap-2">
                                        <button
                                            type="button"
                                            onClick={() => setPeopleCount((p) => Math.max(1, p - 1))}
                                            className="w-7 h-7 rounded-full bg-white/15 hover:bg-white/25 font-bold cursor-pointer"
                                        >
                                            -
                                        </button>
                                        <span className="w-8 text-center text-sm font-extrabold tabular-nums">
                                            {peopleCount}
                                        </span>
                                        <button
                                            type="button"
                                            onClick={() => setPeopleCount((p) => Math.min(20, p + 1))}
                                            className="w-7 h-7 rounded-full bg-white/15 hover:bg-white/25 font-bold cursor-pointer"
                                        >
                                            +
                                        </button>
                                    </div>
                                </div>

                                <div className="pt-3 border-t border-white/15 flex items-center justify-between">
                                    <span className="text-xs text-white/85">Estimasi per Orang</span>
                                    <span className="text-lg font-black text-emerald-300 tabular-nums">
                                        Rp {perPersonEstimate.toLocaleString('id-ID')}
                                    </span>
                                </div>
                            </div>

                            {isUnlocked || isAdmin ? (
                                <div className="space-y-2.5">
                                    <button
                                        type="button"
                                        disabled={totalEstimate <= 0}
                                        onClick={handleCopyCalcShare}
                                        className="w-full py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-amber-950 font-extrabold text-xs flex items-center justify-center gap-2 disabled:opacity-45 cursor-pointer"
                                    >
                                        <span className="material-symbols-outlined text-base">share</span>
                                        <span>
                                            {copiedCalcText ? 'Rincian Tersalin! Tempel ke WA ✓' : 'Salin Rincian Patungan ke WhatsApp'}
                                        </span>
                                    </button>
                                    {selectedCalcSpot && (
                                        <Link
                                            href={`/spot/${selectedCalcSpot.id}`}
                                            className="w-full py-2.5 rounded-xl bg-white/12 hover:bg-white/20 text-white text-xs font-bold flex items-center justify-center gap-1.5"
                                        >
                                            <span>Buka Detail {selectedCalcSpot.name}</span>
                                            <span className="material-symbols-outlined text-sm">arrow_forward</span>
                                        </Link>
                                    )}
                                </div>
                            ) : (
                                <button
                                    type="button"
                                    onClick={() => onSubscribe('food_monthly', false)}
                                    className="w-full py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-amber-950 font-extrabold text-xs flex items-center justify-center gap-2 cursor-pointer"
                                >
                                    <span className="material-symbols-outlined text-base">lock_open</span>
                                    <span>Aktifkan Member (Rp 12.000) untuk Bagikan Rincian</span>
                                </button>
                            )}
                        </div>
                    </div>
                </div>
            )}

            {/* TAB 4: BANDINGKAN 2-3 WARUNG HEAD-TO-HEAD */}
            {activeTab === 'compare' && (
                <div className="space-y-5">
                    {!isUnlocked && !isAdmin && (
                        <div className="p-4 rounded-2xl bg-amber-50 border border-amber-300 flex flex-wrap items-center justify-between gap-3">
                            <p className="text-xs font-bold text-amber-950">
                                Preview perbandingan aktif. Aktifkan <strong>Paket Pencicip (Rp 12.000/bln)</strong> untuk bebas membandingkan seluruh 290+ warung.
                            </p>
                            <button
                                type="button"
                                onClick={() => onSubscribe('food_monthly', false)}
                                className="px-4 py-2 rounded-xl bg-primary text-white text-xs font-extrabold cursor-pointer"
                            >
                                Aktifkan Member
                            </button>
                        </div>
                    )}

                    <div className="p-4 rounded-2xl bg-background-light border border-ink-300 space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <p className="text-xs font-extrabold uppercase tracking-wider text-ink-600">
                                Pilih 2 hingga 3 Warung untuk Dibandingkan ({compareIds.length}/3 dipilih)
                            </p>
                            <input
                                type="text"
                                value={compareSearch}
                                onChange={(e) => setCompareSearch(e.target.value)}
                                placeholder="Cari nama warung..."
                                className="px-3.5 py-1.5 rounded-full border border-ink-300 bg-white text-xs outline-none focus:border-primary w-56"
                            />
                        </div>
                        <div className="flex flex-wrap gap-2 max-h-36 overflow-y-auto pt-1">
                            {catalogSpots
                                .filter((s) =>
                                    !compareSearch.trim()
                                        ? true
                                        : s.name.toLowerCase().includes(compareSearch.toLowerCase()) ||
                                          s.category.toLowerCase().includes(compareSearch.toLowerCase())
                                )
                                .slice(0, 28)
                                .map((spot) => {
                                    const active = compareIds.includes(spot.id);
                                    return (
                                        <button
                                            key={spot.id}
                                            type="button"
                                            onClick={() => toggleCompareSpot(spot.id)}
                                            className={`px-3 py-1.5 rounded-full text-xs font-bold border transition-colors cursor-pointer ${
                                                active
                                                    ? 'bg-primary text-white border-primary'
                                                    : 'bg-white border-ink-300 text-ink-700 hover:border-primary'
                                            }`}
                                        >
                                            {active ? '✓ ' : '+ '}
                                            {spot.name}
                                        </button>
                                    );
                                })}
                        </div>
                    </div>

                    {comparedSpots.length > 0 && (
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            {comparedSpots.map((spot) => {
                                const imgUrl =
                                    spot.imageUrl || getCategoryFallbackImage(spot.category, spot.name);
                                return (
                                    <div
                                        key={spot.id}
                                        className="rounded-3xl border border-ink-300 bg-surface overflow-hidden shadow-xs flex flex-col justify-between"
                                    >
                                        <div>
                                            <div className="relative h-40 w-full bg-ink-100">
                                                <img
                                                    src={imgUrl}
                                                    alt={spot.name}
                                                    className="w-full h-full object-cover"
                                                    onError={(e) => {
                                                        e.currentTarget.onerror = null;
                                                        e.currentTarget.src = getCategoryFallbackImage(
                                                            spot.category,
                                                            spot.name
                                                        );
                                                    }}
                                                />
                                                {spot.is_promoted && (
                                                    <span className="absolute top-3 left-3 px-2.5 py-0.5 rounded-full bg-ink-900/90 text-amber-200 text-[10px] font-extrabold">
                                                        ★ Pilihan Jawa
                                                    </span>
                                                )}
                                            </div>
                                            <div className="p-4 space-y-2.5 text-xs">
                                                <h4 className="font-display font-extrabold text-base text-ink-900 leading-snug">
                                                    {spot.name}
                                                </h4>
                                                <div className="space-y-1.5 pt-2 border-t border-ink-200">
                                                    <div className="flex justify-between gap-2">
                                                        <span className="text-ink-500">Kategori</span>
                                                        <span className="font-bold text-ink-900">{spot.category}</span>
                                                    </div>
                                                    <div className="flex justify-between gap-2">
                                                        <span className="text-ink-500">Harga Mulai</span>
                                                        <span className="font-extrabold text-primary tabular-nums">
                                                            Rp {Number(spot.price).toLocaleString('id-ID')}
                                                        </span>
                                                    </div>
                                                    <div className="flex justify-between gap-2">
                                                        <span className="text-ink-500">Rating</span>
                                                        <span className="font-extrabold text-ink-900 tabular-nums">
                                                            ★ {spot.average_rating} ({spot.review_count} ulasan)
                                                        </span>
                                                    </div>
                                                    <div className="flex justify-between gap-2">
                                                        <span className="text-ink-500">Daftar Menu</span>
                                                        <span className="font-bold text-ink-900">
                                                            {spot.menu_items?.length > 0
                                                                ? `${spot.menu_items.length} menu tercatat`
                                                                : 'Menu dasar'}
                                                        </span>
                                                    </div>
                                                </div>
                                                <p className="text-[11px] text-ink-600 pt-2 border-t border-ink-200 line-clamp-2">
                                                    {spot.address}
                                                </p>
                                                {spot.tags.length > 0 && (
                                                    <div className="flex flex-wrap gap-1 pt-1">
                                                        {spot.tags.map((t) => (
                                                            <span
                                                                key={t}
                                                                className="px-2 py-0.5 rounded-full bg-background-light border border-ink-200 text-[10px] font-bold text-ink-700"
                                                            >
                                                                {t}
                                                            </span>
                                                        ))}
                                                    </div>
                                                )}
                                            </div>
                                        </div>

                                        <div className="p-4 pt-0">
                                            <Link
                                                href={`/spot/${spot.id}`}
                                                className="block w-full py-2.5 rounded-xl bg-ink-900 hover:bg-primary text-white text-center text-xs font-extrabold transition-colors"
                                            >
                                                Buka Detail Tempat →
                                            </Link>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>
            )}

            {/* TAB 5: FOLDER KOLEKSI FAVORIT & LENCANA ULASAN */}
            {activeTab === 'folders' && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
                    <div className="space-y-3">
                        <span className="inline-block px-3 py-1 rounded-full bg-pastel-sage text-pastel-sage-ink text-[11px] font-extrabold uppercase tracking-wider">
                            {isUnlocked || isAdmin ? 'Aktif di Halaman Favorit' : 'Tersedia Mulai Paket Pencicip'}
                        </span>
                        <h3 className="font-display text-xl sm:text-2xl font-extrabold text-ink-900">
                            Kelompokkan Favoritmu per Folder &amp; Bagikan ke Teman
                        </h3>
                        <p className="text-xs sm:text-sm text-ink-600 leading-relaxed">
                            Pisahkan daftar tempat makan favoritmu menjadi beberapa folder seperti{' '}
                            <strong>Kuliner Bareng Pacar</strong>, <strong>Makan Siang Kantor</strong>, atau{' '}
                            <strong>Rute Mudik</strong>—lalu salin satu daftar folder rapi untuk dikirim ke WhatsApp grup dalam 1 klik!
                        </p>
                        <ul className="space-y-1.5 text-xs text-ink-700 pt-1">
                            <li className="flex items-center gap-2">
                                <span className="material-symbols-outlined text-primary text-base">check_circle</span>
                                <span>Buat &amp; ganti folder langsung di halaman Favorit</span>
                            </li>
                            <li className="flex items-center gap-2">
                                <span className="material-symbols-outlined text-primary text-base">check_circle</span>
                                <span>Ekspor isi folder jadi pesan WhatsApp siap kirim</span>
                            </li>
                            <li className="flex items-center gap-2">
                                <span className="material-symbols-outlined text-primary text-base">check_circle</span>
                                <span>Otomatis menampilkan Lencana Member pada ulasanmu</span>
                            </li>
                        </ul>

                        <div className="pt-2 flex flex-wrap gap-2.5">
                            <Link
                                href="/favorites"
                                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-primary hover:bg-primary/90 text-white text-xs font-extrabold shadow-sm"
                            >
                                <span className="material-symbols-outlined text-base">folder_special</span>
                                <span>Buka Halaman Favorit Sekarang</span>
                            </Link>
                            {!isUnlocked && !isAdmin && (
                                <button
                                    type="button"
                                    onClick={() => onSubscribe('food_monthly', false)}
                                    className="inline-flex items-center gap-1.5 px-5 py-3 rounded-xl border border-ink-300 bg-background-light hover:border-primary text-ink-900 text-xs font-extrabold cursor-pointer"
                                >
                                    <span>Aktifkan Pencicip (Rp 12.000)</span>
                                </button>
                            )}
                        </div>
                    </div>

                    <div className="rounded-3xl border border-ink-300 bg-background-light/65 p-5 space-y-3">
                        <p className="text-xs font-extrabold uppercase tracking-wider text-ink-500">
                            Contoh Susunan Folder Favorit Member
                        </p>
                        {[
                            { name: 'Rute Mudik Semarang – Solo', count: '6 warung tersimpan', icon: 'directions_car' },
                            { name: 'Kuliner Malam Bareng Pasangan', count: '4 warung tersimpan', icon: 'favorite' },
                            { name: 'Makan Siang Hemat Kantor', count: '5 warung tersimpan', icon: 'lunch_dining' },
                        ].map((f) => (
                            <div
                                key={f.name}
                                className="flex items-center justify-between gap-3 p-3.5 rounded-2xl bg-surface border border-ink-200"
                            >
                                <div className="flex items-center gap-3">
                                    <span className="w-9 h-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                                        <span className="material-symbols-outlined text-lg">{f.icon}</span>
                                    </span>
                                    <div>
                                        <p className="text-xs sm:text-sm font-bold text-ink-900">{f.name}</p>
                                        <p className="text-[11px] text-ink-500">{f.count}</p>
                                    </div>
                                </div>
                                <span className="material-symbols-outlined text-ink-400 text-lg">chevron_right</span>
                            </div>
                        ))}
                    </div>
                </div>
            )}
        </section>
    );
}
