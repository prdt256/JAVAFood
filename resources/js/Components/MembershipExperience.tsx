import React, { useState } from 'react';
import { Head, Link, useForm, usePage, router } from '@inertiajs/react';
import { WhatsAppIcon } from '@/Components/BrandIcons';
import MembershipCheckoutModal, { normalizePlanForRole, PlanKey } from '@/Components/MembershipCheckoutModal';
import UserMembershipHub, { CatalogSpotItem } from '@/Components/UserMembershipHub';

interface BuahTanganItem {
    id: string;
    name: string;
    subtitle: string;
    minMonths: number;
    requiredTierLabel: string;
    valueLabel: string;
    badge: string;
    image: string;
    description: string;
}

const buahTanganCatalog: BuahTanganItem[] = [
    {
        id: 'bt-semarang-hampers',
        name: 'Hampers Bandeng Presto & Wingko Babat',
        subtitle: 'Kemasan besek bambu khas Semarang',
        minMonths: 1,
        requiredTierLabel: 'Ningrat / Juragan / Sultan',
        valueLabel: 'Senilai Rp 135.000',
        badge: 'Terbuka di Ningrat (Bln 1)',
        image: '/images/merchants/LUMPIA_GANG_LOMBOK/unnamed (2).webp',
        description: '1 kotak Bandeng Duri Lunak Vacuum, 1 besek Wingko Babat isi 20, dan sambal bajak.',
    },
    {
        id: 'bt-merch-voucher',
        name: 'Totebag Batik & Voucher Kuliner Rp 50.000',
        subtitle: 'Merchandise resmi & potongan harga mitra',
        minMonths: 1,
        requiredTierLabel: 'Ningrat / Juragan / Sultan',
        valueLabel: 'Senilai Rp 120.000',
        badge: 'Terbuka di Ningrat (Bln 1)',
        image: '/images/merchants/TOKO_OEN_SEMARANG/unnamed (1).webp',
        description: 'Totebag kanvas motif batik beserta voucher potongan langsung di mitra kuliner JAVAFood.',
    },
    {
        id: 'bt-rempah-keraton',
        name: 'Paket Wedang Uwuh & Kopi Jawa',
        subtitle: 'Racikan rempah tradisional & kopi Temanggung',
        minMonths: 2,
        requiredTierLabel: 'Juragan / Sultan (Min. 2 Bln)',
        valueLabel: 'Senilai Rp 110.000',
        badge: 'Terbuka di Juragan / Sultan',
        image: 'https://images.unsplash.com/photo-1544787219-7f47ccb76574?auto=format&fit=crop&w=700&q=80',
        description: '10 bungkus Wedang Uwuh gula batu, Kopi Robusta Temanggung, dan cangkir lurik.',
    },
    {
        id: 'bt-gudeg-kendil',
        name: 'Paket Gudeg Kendil & Sambal Krecek',
        subtitle: 'Gudeg kering dalam kendil tanah liat',
        minMonths: 3,
        requiredTierLabel: 'Juragan / Sultan (Min. 3 Bln)',
        valueLabel: 'Senilai Rp 165.000',
        badge: 'Terbuka di Juragan / Sultan',
        image: 'https://images.unsplash.com/photo-1512058564366-18510be2db19?auto=format&fit=crop&w=700&q=80',
        description: 'Gudeg kering tahan 48 jam lengkap dengan ayam kampung areh, telur pindang, dan krecek.',
    },
];

const userPaidPlans = [
    {
        id: 'food_monthly' as PlanKey,
        level: 1,
        name: 'Pencicip',
        durationLabel: '1 Bulan (30 Hari)',
        price: 'Rp 12.000',
        originalPrice: 'Rp 25.000',
        period: '/bulan',
        streakBonus: 'Langsung Balik Modal di Voucher Pertama',
        badge: 'Hemat • Level 1',
        popular: false,
        summaryFeatures: [
            'Voucher makan & bonus minuman di mitra pilihan',
            'Itinerary & rute wisata kuliner harian se-Jawa',
            'Kalkulator simulasi tagihan & patungan per orang',
            'Bandingkan 2–3 warung head-to-head',
            'Folder koleksi Favorit & ekspor ke WhatsApp',
        ],
    },
    {
        id: 'food_quarterly' as PlanKey,
        level: 2,
        name: 'Pelancong',
        durationLabel: '3 Bulan (90 Hari)',
        price: 'Rp 29.000',
        originalPrice: 'Rp 60.000',
        period: '/3 bulan',
        streakBonus: 'Hemat 20% + Voucher Rombongan 20%',
        badge: 'Populer • Level 2',
        popular: true,
        summaryFeatures: [
            'Semua fitur Pencicip selama 3 bulan penuh',
            'Terbuka voucher makan keluarga & oleh-oleh 20%',
            'Susun folder rute kuliner mudik tanpa batas',
            'Simulasi patungan & bagikan rencana ke WA grup',
            'Lencana Member di tiap ulasan tempat makan',
        ],
    },
    {
        id: 'food_yearly' as PlanKey,
        level: 3,
        name: 'Penjelajah Sejati',
        durationLabel: '12 Bulan (365 Hari)',
        price: 'Rp 89.000',
        originalPrice: 'Rp 180.000',
        period: '/tahun',
        streakBonus: 'Hemat 38% + Voucher VIP 30%',
        badge: 'Terbaik • Level 3',
        popular: false,
        summaryFeatures: [
            'Akses penuh seluruh fitur kuliner selama 1 tahun',
            'Voucher VIP 30% di seluruh mitra Pilihan Jawa',
            'Kalkulator tagihan, bandingkan warung, & itinerary',
            'Folder favorit kustom & lencana Penjelajah Sejati',
            'Prioritas balasan CS & rekomendasi rute kurator',
        ],
    },
];

const paidPlans = [
    {
        id: 'ningrat_monthly' as PlanKey,
        level: 1,
        name: 'Ningrat',
        durationLabel: '1 Bulan (30 Hari)',
        price: 'Rp 29.000',
        originalPrice: 'Rp 45.000',
        period: '/bulan',
        streakBonus: 'Klaim Buah Tangan Bulan Ke-1',
        badge: 'Level 1',
        popular: false,
        summaryFeatures: [
            'Modul SEO Dasar & Kalkulator Skor Toko',
            '4 Template Dasar Iklan WA & Instagram',
            '2 Voucher Mitra Digital (Diskon 10%)',
            'Layanan Chat CS Prioritas 24/7 tanpa batas',
            'Klaim Buah Tangan Bulan Pertama',
        ],
    },
    {
        id: 'juragan_quarterly' as PlanKey,
        level: 2,
        name: 'Juragan',
        durationLabel: '3 Bulan (90 Hari)',
        price: 'Rp 69.000',
        originalPrice: 'Rp 135.000',
        period: '/3 bulan',
        streakBonus: 'Semua Katalog Buah Tangan Terbuka',
        badge: 'Populer • Level 2',
        popular: true,
        summaryFeatures: [
            'Semua konten & akses Paket Ningrat',
            'Riset Kata Kunci & Tren Kuliner per Kota',
            '10+ Template Script Reels, TikTok & Bundling',
            '4 Voucher Mitra (Diskon 20% + Subsidi Ongkir)',
            'Terbuka seluruh 4 katalog Buah Tangan',
        ],
    },
    {
        id: 'sultan_yearly' as PlanKey,
        level: 3,
        name: 'Sultan',
        durationLabel: '12 Bulan (365 Hari)',
        price: 'Rp 199.000',
        originalPrice: 'Rp 540.000',
        period: '/tahun',
        streakBonus: 'Akses VIP 100% + Buah Tangan Kuartalan',
        badge: 'VIP • Level 3',
        popular: false,
        summaryFeatures: [
            'Semua konten Ningrat & Juragan tanpa gembok',
            'Form Audit Toko & Menu langsung oleh Tim Ahli',
            'Masterclass Ekspansi & Kalender Promo Tahunan',
            '6 Voucher VIP (Diskon 30% + Diskon Promosi Toko)',
            'Buah Tangan rutin tiap kuartal',
        ],
    },
];

const cityKeywordsData: Record<
    string,
    { keyword: string; volume: string; peakHour: string; intent: string; sampleTitle: string }[]
> = {
    Semarang: [
        {
            keyword: 'lumpia basah & goreng semarang oleh-oleh',
            volume: '14.200 pencarian/bln',
            peakHour: '14.00 – 18.00 WIB',
            intent: 'Wisatawan & Oleh-oleh',
            sampleTitle: 'Lumpia Rebung Spesial & Oleh-Oleh Vacuum Semarang',
        },
        {
            keyword: 'soto ayam kampung sarapan semarang',
            volume: '9.800 pencarian/bln',
            peakHour: '06.30 – 10.00 WIB',
            intent: 'Sarapan & Makan Siang',
            sampleTitle: 'Soto Ayam Kampung & Sate Kerang Pak Darmo Semarang',
        },
        {
            keyword: 'gudeg koyor kuliner malam semarang',
            volume: '8.400 pencarian/bln',
            peakHour: '18.30 – 23.00 WIB',
            intent: 'Makan Malam',
            sampleTitle: 'Gudeg Koyor Pedas & Ayam Kampung Semarang',
        },
    ],
    'Solo / Surakarta': [
        {
            keyword: 'sate kambing buntel legendaris solo',
            volume: '12.500 pencarian/bln',
            peakHour: '11.00 – 15.00 WIB',
            intent: 'Makan Siang Keluarga',
            sampleTitle: 'Sate Kambing & Tengkleng Rica Asli Solo',
        },
        {
            keyword: 'nasi liwet solo malam hari',
            volume: '10.100 pencarian/bln',
            peakHour: '18.00 – 22.30 WIB',
            intent: 'Kuliner Malam',
            sampleTitle: 'Nasi Liwet Wongso Lemu & Ayam Areh Solo',
        },
        {
            keyword: 'serabi notosuman oleh oleh solo',
            volume: '7.900 pencarian/bln',
            peakHour: '08.00 – 16.00 WIB',
            intent: 'Camilan & Buah Tangan',
            sampleTitle: 'Serabi Solo Hangat & Kemasan Besek Oleh-Oleh',
        },
    ],
    'Magelang & Salatiga': [
        {
            keyword: 'kupat tahu magelang bumbu kacang',
            volume: '8.700 pencarian/bln',
            peakHour: '09.00 – 14.00 WIB',
            intent: 'Makan Siang & Rombongan',
            sampleTitle: 'Kupat Tahu & Bakwan Sayur Hangat Magelang',
        },
        {
            keyword: 'sate sapi suruh & ronde salatiga',
            volume: '6.900 pencarian/bln',
            peakHour: '16.00 – 21.00 WIB',
            intent: 'Kuliner Sore & Hangat',
            sampleTitle: 'Sate Sapi Bumbu Kacang & Wedang Ronde Salatiga',
        },
    ],
    'Kudus, Pekalongan & Tegal': [
        {
            keyword: 'soto kerbau & lentog tanjung kudus',
            volume: '7.600 pencarian/bln',
            peakHour: '07.00 – 13.00 WIB',
            intent: 'Kuliner Khas Daerah',
            sampleTitle: 'Soto Kerbau Kuah Rempah & Perkedel Kudus',
        },
        {
            keyword: 'nasi megono pekalongan & sate blengong tegal',
            volume: '8.200 pencarian/bln',
            peakHour: '11.00 – 19.00 WIB',
            intent: 'Jalur Pantura & Keluarga',
            sampleTitle: 'Nasi Megono Hangat & Mendoan Lebar Pekalongan',
        },
    ],
};

interface AdTemplateItem {
    id: string;
    minLevel: 1 | 2 | 3;
    tierBadge: string;
    channel: string;
    title: string;
    purpose: string;
    text: string;
}

const adTemplatesBank: AdTemplateItem[] = [
    {
        id: 'tpl-wa-daily',
        minLevel: 1,
        tierBadge: 'Ningrat',
        channel: 'WhatsApp Broadcast',
        title: 'Siaran Menu Harian & Pesan Tanpa Antre',
        purpose: 'Cocok dikirim pukul 10.30 WIB menjelang jam makan siang.',
        text: 'Halo Kak! Hari ini tersedia Paket Komplit Spesial mulai Rp 22.000 (sudah termasuk minum). Bisa makan di tempat atau pesan Paket Besek untuk keluarga di rumah. Balas pesan ini untuk kami siapkan tanpa perlu antre.',
    },
    {
        id: 'tpl-ig-feed',
        minLevel: 1,
        tierBadge: 'Ningrat',
        channel: 'Instagram Feed',
        title: 'Caption Foto Menu Utama & Daftar Harga',
        purpose: 'Tonjolkan keaslian bumbu dan kejelasan harga menu.',
        text: 'Cita rasa autentik dengan racikan bumbu warisan Jawa. Geser foto untuk melihat daftar menu dan harga terbaru kami. Cek titik peta lokasi dan kontak pemesanan langsung di JAVAFood. #KulinerJawa #JAVAFood',
    },
    {
        id: 'tpl-x-thread',
        minLevel: 1,
        tierBadge: 'Ningrat',
        channel: 'X (Twitter)',
        title: 'Rekomendasi Kuliner Singkat & Padat',
        purpose: 'Menjangkau pencari rekomendasi kuliner cepat.',
        text: 'Rekomendasi kuliner khas Jawa dengan porsi pas, kuah rempah hangat, dan harga bersahabat. Lihat daftar menu lengkap, kisaran harga, dan lokasinya langsung di JAVAFood.',
    },
    {
        id: 'tpl-wa-status',
        minLevel: 1,
        tierBadge: 'Ningrat',
        channel: 'Status WhatsApp',
        title: 'Pengumuman Stok & Jam Buka Toko',
        purpose: 'Mengingatkan pelanggan tetap bahwa bumbu/menu segar baru matang.',
        text: 'Kuah kaldu & lauk pendamping hari ini baru saja matang hangat! Kami buka sampai pukul 21.00 WIB. Yang mau dibungkuskan lebih dulu silakan chat nomor ini ya.',
    },
    {
        id: 'tpl-reels-hook',
        minLevel: 2,
        tierBadge: 'Juragan',
        channel: 'Reels / TikTok Script',
        title: 'Script Video 15 Detik: Hook "Rahasia Kuah/Bumbu"',
        purpose: 'Menahan penonton di 3 detik pertama video pendek.',
        text: '[Detik 1-3 Visual tuang kuah panas] "Jangan ngaku pecinta kuliner Jawa kalau belum nyobain gurihnya kaldu rempah yang dimasak 4 jam ini!"\n[Detik 4-10 Visual potongan daging & lauk] "Seporsi komplit cuma Rp 20 ribuan, dagingnya empuk dan bumbunya meresap sampai ke dalam."\n[Detik 11-15 Visual plang nama toko] "Lokasinya gampang dicari, cek menu dan petanya di JAVAFood sekarang!"',
    },
    {
        id: 'tpl-payday-promo',
        minLevel: 2,
        tierBadge: 'Juragan',
        channel: 'Promo Gajian / Akhir Bulan',
        title: 'Strategi Harga Coret Paket Besek Keluarga',
        purpose: 'Meningkatkan nilai transaksi rata-rata (bundling 4 porsi).',
        text: 'SPESIAL MINGGU GAJIAN! Makan bareng keluarga di rumah lebih hemat dengan Paket Besek Komplit (4 Porsi + Lauk Ekstra + Sambal). Harga normal Rp 110.000, khusus minggu ini cukup Rp 89.000! Kuota hanya 25 besek per hari, pesan via WhatsApp sekarang.',
    },
    {
        id: 'tpl-oleh-oleh',
        minLevel: 2,
        tierBadge: 'Juragan',
        channel: 'Kampanye Wisatawan',
        title: 'Promosi Kemasan Vacuum Tahan Perjalanan Luar Kota',
        purpose: 'Menarik wisatawan yang mencari buah tangan aman dibawa pulang.',
        text: 'Bingung cari buah tangan khas Jawa yang tahan lama di perjalanan? Kini menu favorit kami tersedia dalam kemasan Vacuum higienis (tahan hingga 48 jam di suhu ruang). Praktis masuk koper atau bagasi mobil!',
    },
    {
        id: 'tpl-review-followup',
        minLevel: 2,
        tierBadge: 'Juragan',
        channel: 'Retensi Pelanggan',
        title: 'Pesan Terima Kasih & Ajakan Ulasan di JAVAFood',
        purpose: 'Meningkatkan jumlah review bintang 5 agar skor SEO toko naik.',
        text: 'Terima kasih sudah berkunjung hari ini, Kak! Semoga hidangan kami cocok di lidah Kakak sekeluarga. Jika berkenan, bagikan ulasan singkat di halaman toko kami pada web JAVAFood dan tunjukkan saat kunjungan berikutnya untuk mendapatkan gratis minuman hangat.',
    },
    {
        id: 'tpl-sultan-vlogger',
        minLevel: 3,
        tierBadge: 'Sultan VIP',
        channel: 'Undangan Kolaborasi Kreator',
        title: 'Surat Resmi Undang Food Vlogger & Media Kuliner',
        purpose: 'Template profesional mengundang kreator kuliner lokal untuk liputan toko.',
        text: 'Halo Kak [Nama Kreator], salam hangat dari [Nama Toko]. Kami sangat mengapresiasi konten ulasan kuliner Jawa yang Kakak bagikan. Sebagai mitra resmi JAVAFood, kami ingin mengundang Kakak untuk mencicipi langsung menu spesial terbaru kami: [Nama Menu Andalan]. Seluruh hidangan dan paket buah tangan telah kami siapkan khusus sesuai jadwal luang Kakak.',
    },
    {
        id: 'tpl-sultan-catering',
        minLevel: 3,
        tierBadge: 'Sultan VIP',
        channel: 'Penawaran Instansi / Rombongan',
        title: 'Proposal Singkat Pesanan Rombongan Wisata & Kantor',
        purpose: 'Menangkap pesanan partai besar (30–100 porsi sekali pesan).',
        text: 'Melayani Pesanan Rombongan Wisata, Rapat Kantor, & Acara Keluarga! Tersedia pilihan Paket Nasi Kotak / Besek Tradisional mulai Rp 25.000/pax dengan jaminan tepat waktu, bumbu autentik, dan nota resmi. Hubungi jalur prioritas kami untuk sampel menu gratis.',
    },
];

interface VoucherItem {
    id: string;
    code: string;
    minLevel: 1 | 2 | 3;
    tierName: string;
    title: string;
    discountLabel: string;
    validFor: string;
    terms: string;
}

const memberVouchers: VoucherItem[] = [
    {
        id: 'v-ningrat-1',
        code: 'NINGRAT10',
        minLevel: 1,
        tierName: 'Ningrat',
        title: 'Diskon Kuliner Mitra 10%',
        discountLabel: 'Potongan 10%',
        validFor: 'Makan di tempat & bungkus di mitra kuliner bertanda Pilihan',
        terms: 'Maksimal potongan Rp 20.000 tanpa minimum transaksi.',
    },
    {
        id: 'v-ningrat-2',
        code: 'KOPIJAWA15',
        minLevel: 1,
        tierName: 'Ningrat',
        title: 'Potongan Wedang & Kopi Tradisional',
        discountLabel: 'Hemat Rp 15.000',
        validFor: 'Pembelian paket minuman rempah & kopi lokal Jawa',
        terms: 'Minimum pembelian Rp 50.000 di mitra kedai kopi & angkringan.',
    },
    {
        id: 'v-juragan-1',
        code: 'JURAGAN20',
        minLevel: 2,
        tierName: 'Juragan',
        title: 'Diskon Paket Besek & Oleh-Oleh 20%',
        discountLabel: 'Potongan 20%',
        validFor: 'Seluruh mitra oleh-oleh lumpia, bandeng presto, gudeg & wingko',
        terms: 'Maksimal potongan Rp 45.000 untuk pembelian paket keluarga.',
    },
    {
        id: 'v-juragan-2',
        code: 'ONGKIRHEMAT',
        minLevel: 2,
        tierName: 'Juragan',
        title: 'Subsidi Ongkir Pengiriman Kuliner',
        discountLabel: 'Gratis Ongkir Rp 25.000',
        validFor: 'Pengiriman paket kuliner vacuum & hampers antarkota',
        terms: 'Berlaku 3 kali pemakaian selama masa aktif paket Juragan.',
    },
    {
        id: 'v-sultan-1',
        code: 'SULTANVIP30',
        minLevel: 3,
        tierName: 'Sultan VIP',
        title: 'Hak Istimewa Diskon VIP 30%',
        discountLabel: 'Potongan VIP 30%',
        validFor: 'Seluruh mitra kuliner JAVAFood & reservasi makan rombongan',
        terms: 'Maksimal potongan Rp 100.000 per transaksi.',
    },
    {
        id: 'v-sultan-2',
        code: 'PROMOTOKO50',
        minLevel: 3,
        tierName: 'Sultan VIP',
        title: 'Potongan 50% Slot Promosi Beranda (Khusus Merchant)',
        discountLabel: 'Diskon Iklan 50%',
        validFor: 'Penempatan toko di urutan teratas halaman pencarian',
        terms: 'Dapat digunakan langsung melalui menu Promosi di Dashboard Merchant.',
    },
];

interface MerchantSeoSpot {
    id: number;
    name: string;
    address: string;
    description: string;
    menu_count: number;
    has_wa: boolean;
    has_replied_reviews: boolean;
    status: string;
}

interface MembershipExperienceProps {
    embeddedInMerchant?: boolean;
}

export default function MembershipExperience({ embeddedInMerchant = false }: MembershipExperienceProps) {
    const {
        auth,
        flash,
        userTier,
        userPlan,
        streakMonths,
        expiresAt,
        daysRemaining,
        claims,
        catalogSpots = [],
        merchantSpots = [],
    } = usePage<any>().props as {
        auth: any;
        flash: any;
        userTier: string;
        userPlan?: string | null;
        streakMonths: number;
        expiresAt?: string | null;
        daysRemaining: number;
        claims?: any[];
        catalogSpots?: CatalogSpotItem[];
        merchantSpots?: MerchantSeoSpot[];
    };

    const user = auth?.user;
    const isAdmin = user?.role === 'admin';
    const isMerchant = user?.role === 'merchant';
    const isPaid = userTier === 'paid';
    const isEffectivePaid = isPaid || isAdmin;

    const [adminViewSpace, setViewSpace] = useState<'user' | 'merchant'>(embeddedInMerchant ? 'merchant' : 'user');
    const viewSpace: 'user' | 'merchant' = embeddedInMerchant
        ? 'merchant'
        : isAdmin || !user
          ? adminViewSpace
          : isMerchant
            ? 'merchant'
            : 'user';

    const normalizedUserPlan = isPaid
        ? normalizePlanForRole(
              userPlan || (viewSpace === 'merchant' ? 'ningrat_monthly' : 'food_monthly'),
              embeddedInMerchant ? 'merchant' : user?.role
          )
        : null;

    const activeCatalogPlans = viewSpace === 'merchant' ? paidPlans : userPaidPlans;

    const currentLevel: 0 | 1 | 2 | 3 = isAdmin
        ? 3
        : !isPaid
          ? 0
          : normalizedUserPlan === 'sultan_yearly' || normalizedUserPlan === 'food_yearly'
            ? 3
            : normalizedUserPlan === 'juragan_quarterly' || normalizedUserPlan === 'food_quarterly'
              ? 2
              : 1;

    const [selectedPlan, setSelectedPlan] = useState<PlanKey>(
        isPaid ? normalizedUserPlan || (viewSpace === 'merchant' ? 'ningrat_monthly' : 'food_monthly') : 'free'
    );
    const [checkoutModalOpen, setCheckoutModalOpen] = useState(false);
    const [checkoutIsExtension, setCheckoutIsExtension] = useState(false);
    const [showPlanCatalogForMember, setShowPlanCatalogForMember] = useState(false);

    const [activeBenefitTab, setActiveBenefitTab] = useState<'seo' | 'ads' | 'vouchers' | 'buahtangan' | 'vip'>('seo');
    const [adFilterLevel, setAdFilterLevel] = useState<0 | 1 | 2 | 3>(0);
    const [voucherFilterLevel, setVoucherFilterLevel] = useState<0 | 1 | 2 | 3>(0);
    const [selectedCityKeyword, setSelectedCityKeyword] = useState<string>('Semarang');
    const [claimingItem, setClaimingItem] = useState<BuahTanganItem | null>(null);
    const [copiedCode, setCopiedCode] = useState<string | null>(null);

    const handleSelectBenefitTab = (tabId: 'seo' | 'ads' | 'vouchers' | 'buahtangan' | 'vip', shouldScroll = false) => {
        setActiveBenefitTab(tabId);
        if (shouldScroll && typeof document !== 'undefined') {
            document.getElementById('ruang-konten-member')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
    };

    // SEO Simulator State (auto-populated from merchant's real shop when available)
    const [selectedSeoSpotId, setSelectedSeoSpotId] = useState<number | null>(merchantSpots[0]?.id ?? null);
    const selectedSeoSpot = merchantSpots.find((s) => s.id === selectedSeoSpotId) ?? merchantSpots[0] ?? null;

    const [seoSimName, setSeoSimName] = useState(
        selectedSeoSpot ? selectedSeoSpot.name : 'Soto Ayam Kampung Pak Darmo Semarang'
    );
    const [seoSimDesc, setSeoSimDesc] = useState(
        selectedSeoSpot
            ? selectedSeoSpot.description
            : 'Soto ayam kampung khas Semarang dengan kuah kaldu rempah, disajikan bersama sate kerang, perkedel kentang, dan tempe garit hangat.'
    );
    const [seoSimMenuCount, setSeoSimMenuCount] = useState(selectedSeoSpot ? selectedSeoSpot.menu_count : 4);
    const [seoSimHasWa, setSeoSimHasWa] = useState(selectedSeoSpot ? selectedSeoSpot.has_wa : true);
    const [seoSimReplyReviews, setSeoSimReplyReviews] = useState(
        selectedSeoSpot ? selectedSeoSpot.has_replied_reviews : true
    );
    const [seoSaving, setSeoSaving] = useState(false);

    const loadSpotIntoSeoCalculator = (spot: MerchantSeoSpot) => {
        setSelectedSeoSpotId(spot.id);
        setSeoSimName(spot.name);
        setSeoSimDesc(spot.description);
        setSeoSimMenuCount(spot.menu_count);
        setSeoSimHasWa(spot.has_wa);
        setSeoSimReplyReviews(spot.has_replied_reviews);
    };

    const isSeoModifiedFromSpot = Boolean(
        selectedSeoSpot &&
            (seoSimName !== selectedSeoSpot.name ||
                seoSimDesc !== selectedSeoSpot.description ||
                seoSimMenuCount !== selectedSeoSpot.menu_count ||
                seoSimHasWa !== selectedSeoSpot.has_wa ||
                seoSimReplyReviews !== selectedSeoSpot.has_replied_reviews)
    );

    const handleApplySeoToShop = () => {
        if (!selectedSeoSpot || seoSaving) return;
        setSeoSaving(true);
        router.post(
            '/merchant/membership/apply-seo',
            {
                spot_id: selectedSeoSpot.id,
                name: seoSimName,
                description: seoSimDesc,
            },
            {
                preserveScroll: true,
                onFinish: () => setSeoSaving(false),
            }
        );
    };

    const auditForm = useForm({
        topic: 'Audit Toko VIP Sultan',
        message: '',
    });
    const [auditShopName, setAuditShopName] = useState('');
    const [auditCity, setAuditCity] = useState('Semarang');
    const [auditGoal, setAuditGoal] = useState('Meningkatkan urutan tampil di pencarian & optimasi foto menu');

    const addressKeywords = (selectedSeoSpot?.address || '')
        .toLowerCase()
        .split(/[^a-z0-9]+/)
        .filter((w) => w.length >= 4 && !['jalan', 'kota', 'kabupaten', 'jawa', 'tengah', 'timur', 'barat'].includes(w));

    const seoChecks = [
        {
            title: 'Nama Menu Utama & Lokasi di Nama Toko',
            passed:
                seoSimName.trim().length >= 12 &&
                (/semarang|solo|surakarta|magelang|salatiga|kudus|jepara|demak|kendal|pekalongan|tegal|jawa|soto|gudeg|lumpia|bakmi|tahu|ayam|sate|nasi|warung|rm|serabi|kupat/i.test(
                    seoSimName
                ) ||
                    addressKeywords.some((kw) => seoSimName.toLowerCase().includes(kw))),
            weight: 25,
            advice: 'Gunakan format: [Menu Utama] + [Nama Toko] + [Kota], contoh: "Soto Ayam Pak Darmo Semarang".',
        },
        {
            title: 'Deskripsi Lengkap (Min. 80 Karakter)',
            passed: seoSimDesc.trim().length >= 80,
            weight: 25,
            advice: 'Jelaskan bahan utama, cita rasa, dan lauk pendamping minimal dalam 80 karakter.',
        },
        {
            title: 'Daftar Menu & Harga (Min. 3 Menu)',
            passed: seoSimMenuCount >= 3,
            weight: 20,
            advice: 'Cantumkan minimal 3 menu beserta harga di halaman toko.',
        },
        {
            title: 'Kontak WhatsApp & Media Sosial Aktif',
            passed: seoSimHasWa,
            weight: 15,
            advice: 'Isi nomor WhatsApp agar pengunjung dapat langsung menghubungi toko.',
        },
        {
            title: 'Aktif Membalas Ulasan Pelanggan',
            passed: seoSimReplyReviews,
            weight: 15,
            advice: 'Balas ulasan pelanggan untuk meningkatkan kepercayaan pengunjung baru.',
        },
    ];
    const simulatedSeoScore = seoChecks.reduce((acc, item) => acc + (item.passed ? item.weight : 0), 0);

    const claimForm = useForm({
        item_id: '',
        item_name: '',
        recipient_name: user?.name || '',
        phone: '081225008899',
        address: 'Jl. Pemuda No. 10, Kota Semarang',
        delivery_method: 'delivery',
    });

    const handleSubscribe = (planId: PlanKey, isExtension = false) => {
        if (!user) {
            router.get('/login');
            return;
        }
        setSelectedPlan(normalizePlanForRole(planId, embeddedInMerchant ? 'merchant' : user?.role));
        setCheckoutIsExtension(isExtension);
        setCheckoutModalOpen(true);
    };

    const openClaimModal = (item: BuahTanganItem) => {
        if (!user) {
            router.get('/login');
            return;
        }
        setClaimingItem(item);
        claimForm.setData({
            item_id: item.id,
            item_name: item.name,
            recipient_name: user?.name || '',
            phone: '081225008899',
            address: 'Jl. Pemuda No. 10, Kota Semarang',
            delivery_method: 'delivery',
        });
    };

    const submitClaim = (e: React.FormEvent) => {
        e.preventDefault();
        claimForm.post('/membership/claim-buah-tangan', {
            preserveScroll: true,
            onSuccess: () => setClaimingItem(null),
        });
    };

    const submitSultanAudit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!auditShopName.trim()) return;
        router.post(
            '/support/messages',
            {
                topic: 'Audit Toko VIP Sultan',
                message: `[PERMINTAAN AUDIT VIP SULTAN] Nama Toko/Usaha: ${auditShopName} (${auditCity}) | Fokus Optimasi: ${auditGoal}`,
            },
            {
                preserveScroll: true,
                onSuccess: () => {
                    setAuditShopName('');
                },
            }
        );
    };

    const openLiveChat = () => {
        router.visit('/profile#cs');
    };

    const handleCopyText = (text: string, id: string) => {
        navigator.clipboard.writeText(text);
        setCopiedCode(id);
        setTimeout(() => setCopiedCode(null), 2000);
    };

    const allActivePlanLookup = [...userPaidPlans, ...paidPlans];
    const activePlanDetails =
        allActivePlanLookup.find((p) => p.id === normalizedUserPlan) ||
        (viewSpace === 'merchant' ? paidPlans[2] : userPaidPlans[2]);
    const memberCardCode = user
        ? isAdmin
            ? `JF-ADMIN-${String(user.id).padStart(4, '0')}`
            : `JF-MBR-${String(user.id).padStart(4, '0')}-${currentLevel === 3 ? 'VIP' : currentLevel === 2 ? 'LVL2' : 'LVL1'}`
        : 'JF-GUEST';

    const heroBackground =
        currentLevel === 3
            ? 'linear-gradient(135deg, #18181b 0%, #451a03 55%, #b45309 100%)'
            : currentLevel === 2
              ? 'linear-gradient(135deg, #064e3b 0%, #115e59 55%, #0f766e 100%)'
              : currentLevel === 1
                ? 'linear-gradient(135deg, #3b1708 0%, #7c2d12 55%, #b5471f 100%)'
                : 'linear-gradient(135deg, #1e293b 0%, #3b1708 60%, #7c2d12 100%)';

    const heroContent = (
        <div className={embeddedInMerchant ? 'relative z-10' : 'max-w-6xl mx-auto relative z-10'}>
            <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
                {!embeddedInMerchant ? (
                    <Link
                        href="/"
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white/15 hover:bg-white/25 text-white text-xs font-bold backdrop-blur-sm transition-all"
                    >
                        <span className="material-symbols-outlined text-base">arrow_back</span>
                        Beranda
                    </Link>
                ) : (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 text-amber-200 text-xs font-bold border border-white/20">
                        <span className="material-symbols-outlined text-sm">workspace_premium</span>
                        Membership Panel Merchant
                    </span>
                )}
                <div className="flex items-center gap-2">
                    {!embeddedInMerchant && user?.role === 'merchant' && (
                        <Link
                            href="/merchant/dashboard"
                            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-amber-400 text-amber-950 text-xs font-extrabold hover:bg-amber-300 transition-all"
                        >
                            <span className="material-symbols-outlined text-sm">storefront</span>
                            Dashboard Merchant
                        </Link>
                    )}
                    {(isEffectivePaid || !user || isAdmin) && (
                        <button
                            type="button"
                            onClick={() => setShowPlanCatalogForMember((prev) => !prev)}
                            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white/15 hover:bg-white/25 text-white text-xs font-bold border border-white/25 transition-all cursor-pointer"
                        >
                            <span className="material-symbols-outlined text-sm">swap_horiz</span>
                            {showPlanCatalogForMember ? 'Tutup Pilihan Paket' : 'Lihat / Ubah Paket'}
                        </button>
                    )}
                </div>
            </div>

            {!embeddedInMerchant && (isAdmin || !user) && (
                <div className="mb-6 p-2 rounded-2xl bg-black/25 border border-white/15 inline-flex flex-wrap items-center gap-2">
                    <span className="text-[11px] font-bold text-amber-200 px-2">
                        {isAdmin ? 'Mode Tampilan Admin (100% Terbuka):' : 'Pilih Jalur Program:'}
                    </span>
                    <button
                        type="button"
                        onClick={() => setViewSpace('user')}
                        className={`px-3.5 py-1.5 rounded-xl text-xs font-extrabold transition-all cursor-pointer ${
                            viewSpace === 'user' ? 'bg-amber-400 text-amber-950 shadow' : 'text-white/85 hover:bg-white/10'
                        }`}
                    >
                        Penikmat Kuliner (Mulai Rp 12rb)
                    </button>
                    <button
                        type="button"
                        onClick={() => setViewSpace('merchant')}
                        className={`px-3.5 py-1.5 rounded-xl text-xs font-extrabold transition-all cursor-pointer ${
                            viewSpace === 'merchant'
                                ? 'bg-amber-400 text-amber-950 shadow'
                                : 'text-white/85 hover:bg-white/10'
                        }`}
                    >
                        Mitra Warung (Mulai Rp 29rb)
                    </button>
                </div>
            )}

            {isEffectivePaid ? (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                    <div className="lg:col-span-7 space-y-3">
                        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-400/20 border border-amber-300/40 text-amber-200 text-xs font-extrabold">
                            <span className="material-symbols-outlined text-sm">verified</span>
                            <span>
                                {isAdmin
                                    ? `Akses Penuh Admin — ${viewSpace === 'user' ? 'Ruang Penikmat Kuliner' : 'Ruang Mitra Warung'} (100% Terbuka)`
                                    : `Ruang Member ${activePlanDetails.name} (Level ${currentLevel}/3)`}
                            </span>
                        </div>
                        <h1 className="font-display text-3xl md:text-4xl font-extrabold tracking-tight leading-tight">
                            {isAdmin
                                ? `Kontrol Penuh ${viewSpace === 'user' ? 'Penikmat Kuliner' : 'Mitra Warung'}, ${user?.name}`
                                : `Selamat Datang di Ruang Member ${activePlanDetails.name}, ${user?.name}!`}
                        </h1>
                        <p className="text-white/85 text-sm md:text-base leading-relaxed max-w-2xl">
                            {isAdmin
                                ? 'Sebagai Admin, Anda bebas meninjau, menguji, dan menggunakan seluruh modul tanpa batasan paywall maupun paket.'
                                : viewSpace === 'user'
                                  ? 'Seluruh fitur hemat & rencana kulineran Anda siap digunakan sekarang: voucher mitra, rute wisata kuliner, kalkulator tagihan & patungan, compare warung, hingga folder favorit!'
                                  : currentLevel === 3
                                    ? 'Seluruh modul VIP Sultan Anda telah aktif 100% tanpa gembok. Gunakan tools SEO, bank template iklan, voucher 30%, buah tangan, dan audit toko VIP.'
                                    : currentLevel === 2
                                      ? 'Akses Paket Juragan aktif! Kalkulator SEO, Riset Kata Kunci Lokal, Template Iklan Lanjutan, Voucher 20%, dan seluruh Katalog Buah Tangan terbuka.'
                                      : 'Akses Paket Ningrat aktif! Kalkulator Skor SEO Toko, 4 Template Dasar Promosi, Voucher 10%, dan Buah Tangan Bulan Ke-1 terbuka.'}
                        </p>

                        {viewSpace === 'merchant' && (
                            <div className="flex flex-wrap gap-2 pt-2">
                                {[
                                    { id: 'seo' as const, icon: 'travel_explore', label: 'Tools SEO Toko' },
                                    { id: 'ads' as const, icon: 'campaign', label: 'Template Iklan' },
                                    { id: 'vouchers' as const, icon: 'confirmation_number', label: 'Voucher Mitra' },
                                    { id: 'buahtangan' as const, icon: 'redeem', label: 'Klaim Buah Tangan' },
                                    { id: 'vip' as const, icon: 'support_agent', label: 'Konsultasi & Audit' },
                                ].map((pill) => {
                                    const isPillActive = activeBenefitTab === pill.id;
                                    return (
                                        <button
                                            key={pill.id}
                                            type="button"
                                            onClick={() => handleSelectBenefitTab(pill.id, true)}
                                            className={`px-4 py-2 rounded-xl text-xs flex items-center gap-1.5 transition-all cursor-pointer ${
                                                isPillActive
                                                    ? 'bg-amber-400 text-amber-950 font-extrabold ring-2 ring-white shadow-lg scale-[1.03]'
                                                    : 'bg-white/10 hover:bg-white/20 text-white/90 font-bold border border-white/20'
                                            }`}
                                        >
                                            <span className="material-symbols-outlined text-base">{pill.icon}</span>
                                            <span>{pill.label}</span>
                                            {isPillActive && <span className="w-2 h-2 rounded-full bg-amber-950 ml-0.5" />}
                                        </button>
                                    );
                                })}
                            </div>
                        )}
                    </div>

                    <div className="lg:col-span-5">
                        <div className="rounded-3xl bg-linear-to-br from-white/15 to-black/30 backdrop-blur-md border border-amber-300/30 p-6 shadow-2xl relative overflow-hidden">
                            <div className="flex items-start justify-between mb-4">
                                <div>
                                    <span className="text-[10px] font-mono uppercase tracking-widest text-amber-300 block">
                                        {isAdmin ? 'KARTU SUPER ADMIN' : 'KARTU IDENTITAS MEMBER'}
                                    </span>
                                    <h2 className="font-display text-2xl font-extrabold text-white mt-0.5">
                                        {isAdmin ? 'Admin Full Access' : `Paket ${activePlanDetails.name}`}
                                    </h2>
                                    <p className="text-xs font-mono text-white/75 mt-0.5">{memberCardCode}</p>
                                </div>
                                <div className="h-12 w-12 rounded-2xl bg-amber-400 text-amber-950 flex items-center justify-center shadow-md">
                                    <span className="material-symbols-outlined text-2xl">
                                        {isAdmin
                                            ? 'shield_person'
                                            : currentLevel === 3
                                              ? 'diamond'
                                              : currentLevel === 2
                                                ? 'workspace_premium'
                                                : 'military_tech'}
                                    </span>
                                </div>
                            </div>

                            <div className="grid grid-cols-3 gap-2 text-xs mb-4">
                                <div className="bg-black/30 rounded-xl p-2.5 border border-white/10">
                                    <span className="text-[10px] text-white/70 block">Masa Aktif</span>
                                    <span className="font-extrabold text-amber-300">
                                        {isAdmin ? 'Permanen' : `${daysRemaining || streakMonths * 30} Hari`}
                                    </span>
                                </div>
                                <div className="bg-black/30 rounded-xl p-2.5 border border-white/10">
                                    <span className="text-[10px] text-white/70 block">Berlaku S/D</span>
                                    <span className="font-bold text-white">{isAdmin ? 'Selamanya' : expiresAt || '-'}</span>
                                </div>
                                <div className="bg-black/30 rounded-xl p-2.5 border border-white/10">
                                    <span className="text-[10px] text-white/70 block">Level Akses</span>
                                    <span className="font-extrabold text-emerald-300">
                                        {isAdmin || currentLevel === 3 ? '100% VIP' : `Level ${currentLevel}/3`}
                                    </span>
                                </div>
                            </div>

                            {!isAdmin && (
                                <div className="flex flex-wrap gap-2">
                                    {currentLevel < 3 && (
                                        <button
                                            type="button"
                                            onClick={() => {
                                                const nextPlan =
                                                    viewSpace === 'user'
                                                        ? currentLevel === 1
                                                            ? 'food_quarterly'
                                                            : 'food_yearly'
                                                        : currentLevel === 1
                                                          ? 'juragan_quarterly'
                                                          : 'sultan_yearly';
                                                handleSubscribe(nextPlan, false);
                                            }}
                                            className="flex-1 py-2.5 px-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-amber-950 font-extrabold text-xs transition-all flex items-center justify-center gap-1.5 shadow cursor-pointer"
                                        >
                                            <span className="material-symbols-outlined text-sm">upgrade</span>
                                            Upgrade Paket
                                        </button>
                                    )}
                                    <button
                                        type="button"
                                        onClick={() => handleSubscribe(userPlan as PlanKey, true)}
                                        className="py-2.5 px-3.5 rounded-xl bg-white/15 hover:bg-white/25 text-white font-bold text-xs transition-all cursor-pointer"
                                    >
                                        Perpanjang
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => handleSubscribe('free', false)}
                                        className="py-2.5 px-3 rounded-xl bg-black/25 hover:bg-black/40 text-white/80 font-semibold text-xs transition-all cursor-pointer"
                                    >
                                        Ke Gratis
                                    </button>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            ) : (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                    <div className="lg:col-span-7 space-y-3">
                        <span className="inline-block px-3 py-1 rounded-full bg-amber-400/20 border border-amber-300/30 text-amber-200 text-xs font-bold">
                            {viewSpace === 'merchant'
                                ? 'Program Mitra Warung JAVAFood'
                                : 'Program Penikmat Kuliner JAVAFood'}
                        </span>
                        <h1 className="font-display text-3xl md:text-4xl font-extrabold tracking-tight leading-tight">
                            {viewSpace === 'merchant'
                                ? 'Tingkatkan Kunjungan Warung dengan Tools SEO, Iklan & Audit Ahli'
                                : 'Jajan Lebih Hemat, Rencanakan Kulineran & Hitung Patungan Sekejap'}
                        </h1>
                        <p className="text-white/85 text-sm md:text-base leading-relaxed max-w-2xl">
                            {viewSpace === 'merchant'
                                ? 'Pilih paket Mitra Warung mulai Rp 29.000/bulan untuk membuka kalkulator SEO, kata kunci kota, template promosi, dan buah tangan.'
                                : 'Mulai Rp 12.000/bulan (seharga 1 porsi makan), langsung buka Voucher Warung Mitra, Rute Kuliner Jawa, Kalkulator Tagihan & Patungan, Bandingkan Warung, dan Folder Favorit.'}
                        </p>
                        <div className="flex flex-wrap gap-3 pt-2">
                            <a
                                href="#pilih-paket"
                                className="px-5 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-amber-950 font-extrabold text-xs md:text-sm flex items-center gap-2 shadow transition-all"
                            >
                                Pilih Paket Membership
                            </a>
                            <a
                                href="#ruang-konten-member"
                                className="px-5 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 text-white font-bold text-xs md:text-sm flex items-center gap-2 border border-white/25 transition-all"
                            >
                                Coba Preview Fitur
                            </a>
                        </div>
                    </div>

                    <div className="lg:col-span-5">
                        <div className="rounded-3xl bg-white/10 backdrop-blur-md border border-white/20 p-6 shadow-xl space-y-3 text-xs">
                            <div className="flex items-center justify-between">
                                <div>
                                    <p className="text-amber-200 font-bold uppercase tracking-wider">Status Akun Saat Ini</p>
                                    <h2 className="font-display text-2xl font-extrabold text-white mt-0.5">
                                        {!user ? 'Belum Login' : 'Paket Gratis'}
                                    </h2>
                                </div>
                                <div className="h-11 w-11 rounded-2xl bg-white/15 flex items-center justify-center">
                                    <span className="material-symbols-outlined text-2xl">lock_open</span>
                                </div>
                            </div>
                            <p className="text-white/80 leading-relaxed">
                                {viewSpace === 'merchant'
                                    ? 'Aktifkan paket mitra untuk membuka tools SEO toko, riset kata kunci kota, dan template promosi.'
                                    : 'Aktifkan paket Pencicip hanya Rp 12.000/bulan — langsung balik modal di voucher jajan pertama!'}
                            </p>
                            <button
                                type="button"
                                onClick={() =>
                                    handleSubscribe(
                                        viewSpace === 'merchant' ? 'ningrat_monthly' : 'food_monthly',
                                        false
                                    )
                                }
                                className="w-full py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-amber-950 font-extrabold transition-all shadow cursor-pointer"
                            >
                                {viewSpace === 'merchant'
                                    ? 'Aktifkan Ningrat (1 Bulan — Rp 29.000)'
                                    : 'Aktifkan Pencicip (1 Bulan — Rp 12.000)'}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );

    const bodyContent = (
        <>
            {flash?.success && (
                <div className="p-4 rounded-2xl bg-green-50 border border-green-400 text-green-900 flex items-center gap-3 shadow-sm">
                    <span className="material-symbols-outlined text-green-600 text-xl">check_circle</span>
                    <p className="text-sm font-bold">{flash.success}</p>
                </div>
            )}

            {auth?.pending_membership && (
                <div className="p-5 rounded-2xl bg-amber-50 border border-amber-300 text-amber-950 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs">
                    <div className="flex items-start gap-3">
                        <span className="material-symbols-outlined text-amber-700 text-2xl mt-0.5">pending_actions</span>
                        <div className="text-xs sm:text-sm space-y-0.5">
                            <p className="font-extrabold text-amber-950">
                                Pengajuan {auth.pending_membership.package_name} Menunggu Persetujuan Admin
                            </p>
                            <p className="text-amber-900/90">
                                Order ID <code className="font-mono font-bold">{auth.pending_membership.order_id}</code> · Rp{' '}
                                {Number(auth.pending_membership.amount).toLocaleString('id-ID')} (
                                {auth.pending_membership.payment_method}). Semua fitur member otomatis terbuka begitu disetujui Admin.
                            </p>
                        </div>
                    </div>
                </div>
            )}

            {(!isPaid || showPlanCatalogForMember) && (
                <section id="pilih-paket" className="bg-surface rounded-3xl border border-ink-300 p-6 md:p-8 shadow-sm">
                    <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
                        <div>
                            <span className="text-xs font-extrabold uppercase tracking-wider text-primary">
                                Pilihan Tier Membership
                            </span>
                            <h2 className="font-display text-2xl font-extrabold text-ink-900 mt-0.5">
                                Pilih Paket Sesuai Kebutuhan Anda
                            </h2>
                            <p className="text-xs text-ink-500 mt-0.5">
                                Klik salah satu paket untuk membuka jendela konfirmasi &amp; pembayaran.
                            </p>
                        </div>
                        {isPaid && (
                            <button
                                type="button"
                                onClick={() => setShowPlanCatalogForMember(false)}
                                className="px-3.5 py-1.5 rounded-xl border border-ink-300 text-xs font-bold text-ink-600 hover:bg-ink-100 cursor-pointer"
                            >
                                Tutup Katalog Paket
                            </button>
                        )}
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
                        <div
                            onClick={() => handleSubscribe('free', false)}
                            className={`rounded-3xl p-6 border-2 flex flex-col justify-between cursor-pointer transition-all ${
                                !isPaid
                                    ? 'border-emerald-600 bg-emerald-50/20 shadow-md ring-2 ring-emerald-500/20'
                                    : selectedPlan === 'free'
                                      ? 'border-primary bg-amber-50/40 shadow-md ring-2 ring-primary/20'
                                      : 'border-ink-200 bg-surface hover:border-ink-400'
                            }`}
                        >
                            <div>
                                <div className="flex items-center justify-between mb-3">
                                    <span className="px-2.5 py-1 rounded-full bg-ink-200 text-ink-800 text-[11px] font-bold">
                                        Level 0
                                    </span>
                                    {!isPaid && (
                                        <span className="text-[11px] font-extrabold text-emerald-700 bg-emerald-100 px-2.5 py-0.5 rounded-full">
                                            Aktif
                                        </span>
                                    )}
                                </div>
                                <h3 className="font-display text-xl font-bold text-ink-900">Gratis</h3>
                                <div className="mt-2 mb-4">
                                    <span className="text-2xl font-extrabold text-ink-900">Rp 0</span>
                                    <span className="text-xs text-ink-600 font-medium"> / selamanya</span>
                                </div>

                                <ul className="space-y-2 text-xs text-ink-800 border-t border-ink-200 pt-4">
                                    <li className="flex items-start gap-2">
                                        <span className="material-symbols-outlined text-green-700 text-base shrink-0">check_circle</span>
                                        <span>Jelajah direktori, menu, &amp; harga</span>
                                    </li>
                                    <li className="flex items-start gap-2">
                                        <span className="material-symbols-outlined text-amber-700 text-base shrink-0">info</span>
                                        <span>Chat CS maks. 3 pesan/hari</span>
                                    </li>
                                    <li className="flex items-start gap-2 text-ink-500">
                                        <span className="material-symbols-outlined text-ink-500 text-base shrink-0">lock</span>
                                        <span>
                                            {viewSpace === 'merchant'
                                                ? 'Tanpa modul SEO & template iklan'
                                                : 'Tanpa voucher mitra & rute kuliner'}
                                        </span>
                                    </li>
                                    <li className="flex items-start gap-2 text-ink-500">
                                        <span className="material-symbols-outlined text-ink-500 text-base shrink-0">lock</span>
                                        <span>
                                            {viewSpace === 'merchant'
                                                ? 'Tanpa voucher & buah tangan'
                                                : 'Tanpa patungan, compare & folder favorit'}
                                        </span>
                                    </li>
                                </ul>
                            </div>

                            <div className="mt-6 pt-4 border-t border-ink-200">
                                <button
                                    type="button"
                                    disabled={!isPaid}
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        handleSubscribe('free', false);
                                    }}
                                    className="w-full py-2.5 rounded-xl border border-ink-300 text-ink-700 font-bold text-xs disabled:opacity-50"
                                >
                                    {!isPaid ? 'Paket Saat Ini' : 'Ubah ke Paket Gratis'}
                                </button>
                            </div>
                        </div>

                        {activeCatalogPlans.map((plan) => {
                            const isCurrentPlan = isPaid && normalizedUserPlan === plan.id;
                            const isPreviewSelected = selectedPlan === plan.id;
                            return (
                                <div
                                    key={plan.id}
                                    onClick={() => handleSubscribe(plan.id, isCurrentPlan)}
                                    className={`rounded-3xl p-6 border-2 flex flex-col justify-between cursor-pointer transition-all relative ${
                                        isCurrentPlan
                                            ? 'border-emerald-600 bg-emerald-50/20 shadow-md ring-2 ring-emerald-500/20'
                                            : isPreviewSelected
                                              ? 'border-primary bg-linear-to-b from-amber-50/80 to-surface shadow-lg'
                                              : 'border-ink-300 bg-surface hover:border-primary/60 hover:shadow-md'
                                    }`}
                                >
                                    {plan.popular && (
                                        <div className="absolute -top-3 right-5 px-3 py-0.5 rounded-full bg-primary text-white text-[10px] font-extrabold uppercase tracking-wider shadow">
                                            {plan.badge}
                                        </div>
                                    )}

                                    <div>
                                        <div className="flex items-center justify-between mb-2">
                                            <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-900 text-[11px] font-bold">
                                                {plan.durationLabel}
                                            </span>
                                            {isCurrentPlan && (
                                                <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[11px] font-extrabold">
                                                    Aktif
                                                </span>
                                            )}
                                        </div>
                                        <h3 className="font-display text-xl font-bold text-ink-900">{plan.name}</h3>
                                        <div className="mt-2 mb-0.5 flex items-baseline gap-1">
                                            <span className="text-2xl font-extrabold text-primary">{plan.price}</span>
                                            <span className="text-xs text-ink-600 font-medium">{plan.period}</span>
                                        </div>
                                        <p className="text-[11px] text-ink-500 font-medium line-through mb-3">{plan.originalPrice}</p>

                                        <div className="mb-3 px-3 py-1.5 rounded-xl bg-amber-100/70 border border-amber-300 text-amber-950 text-[11px] font-bold flex items-center gap-1.5">
                                            <span className="material-symbols-outlined text-sm">redeem</span>
                                            <span>{plan.streakBonus}</span>
                                        </div>

                                        <ul className="space-y-2 text-xs text-ink-800 border-t border-ink-200 pt-3">
                                            {plan.summaryFeatures.map((feat, idx) => (
                                                <li key={idx} className="flex items-start gap-2">
                                                    <span className="material-symbols-outlined text-primary text-base shrink-0">check_circle</span>
                                                    <span>{feat}</span>
                                                </li>
                                            ))}
                                        </ul>
                                    </div>

                                    <div className="mt-6 pt-4 border-t border-ink-200">
                                        <button
                                            type="button"
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                handleSubscribe(plan.id, isCurrentPlan);
                                            }}
                                            className={`w-full py-2.5 rounded-xl font-extrabold text-xs transition-all shadow-sm ${
                                                isCurrentPlan
                                                    ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                                                    : 'bg-primary hover:bg-primary/90 text-white'
                                            }`}
                                        >
                                            {isCurrentPlan ? 'Perpanjang Paket' : `Pilih ${plan.name}`}
                                        </button>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </section>
            )}

            {viewSpace === 'user' ? (
                <UserMembershipHub
                    isUnlocked={isEffectivePaid}
                    accessLevel={currentLevel}
                    isAdmin={isAdmin}
                    catalogSpots={catalogSpots}
                    onSubscribe={handleSubscribe}
                />
            ) : (
                <section id="ruang-konten-member" className="bg-surface rounded-3xl border border-ink-300 p-6 md:p-8 shadow-sm">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-ink-200 mb-6">
                        <div>
                            <div className="flex items-center gap-2">
                                <span className="text-xs font-extrabold uppercase tracking-wider text-primary">
                                    {isAdmin
                                        ? 'Admin Full Access — Mode Kurator & Mitra Level 3'
                                        : isPaid
                                          ? `Konten Aktif Tier ${activePlanDetails.name}`
                                          : 'Preview Ruang Member'}
                                </span>
                                <span
                                    className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold ${
                                        currentLevel === 3
                                            ? 'bg-amber-900 text-amber-100'
                                            : currentLevel === 2
                                              ? 'bg-emerald-100 text-emerald-800'
                                              : currentLevel === 1
                                                ? 'bg-amber-100 text-amber-900'
                                                : 'bg-ink-200 text-ink-700'
                                    }`}
                                >
                                    {currentLevel === 3
                                        ? 'Akses Penuh Sultan (Level 3/3)'
                                        : currentLevel === 2
                                          ? 'Akses Juragan (Level 2/3)'
                                          : currentLevel === 1
                                            ? 'Akses Ningrat (Level 1/3)'
                                            : 'Mode Preview (Terkunci)'}
                                </span>
                            </div>
                            <h2 className="font-display text-2xl font-extrabold text-ink-900 mt-1">
                                Tools, Template, Voucher &amp; Benefit Member
                            </h2>
                        </div>

                        {currentLevel < 3 && (
                            <button
                                type="button"
                                onClick={() =>
                                    handleSubscribe(
                                        currentLevel === 0
                                            ? 'ningrat_monthly'
                                            : currentLevel === 1
                                              ? 'juragan_quarterly'
                                              : 'sultan_yearly',
                                        false
                                    )
                                }
                                className="px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-extrabold text-xs flex items-center gap-1.5 shadow-sm shrink-0 cursor-pointer"
                            >
                                <span className="material-symbols-outlined text-base">lock_open</span>
                                {currentLevel === 0
                                    ? 'Buka Konten (Mulai Rp 29.000)'
                                    : currentLevel === 1
                                      ? 'Upgrade ke Juragan (Buka Level 2)'
                                      : 'Upgrade ke Sultan (Buka Semua VIP)'}
                            </button>
                        )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5 pb-4">
                        {[
                            {
                                id: 'seo' as const,
                                icon: 'travel_explore',
                                label: '1. Modul & Tools SEO',
                                sub: 'Kalkulator & Kata Kunci',
                                count: '2 Alat',
                            },
                            {
                                id: 'ads' as const,
                                icon: 'campaign',
                                label: '2. Bank Template Iklan',
                                sub: 'Script WA, IG & Reels',
                                count: `${adTemplatesBank.length} Teks`,
                            },
                            {
                                id: 'vouchers' as const,
                                icon: 'confirmation_number',
                                label: '3. Voucher Digital Mitra',
                                sub: 'Diskon Kuliner & Ongkir',
                                count: `${memberVouchers.length} Kode`,
                            },
                            {
                                id: 'buahtangan' as const,
                                icon: 'redeem',
                                label: '4. Klaim Buah Tangan',
                                sub: 'Hampers & Oleh-Oleh',
                                count: '4 Paket',
                            },
                            {
                                id: 'vip' as const,
                                icon: 'support_agent',
                                label: '5. Konsultasi & Audit',
                                sub: 'CS 24/7 & Tim Ahli',
                                count: 'Prioritas',
                            },
                        ].map((tab) => {
                            const isTabActive = activeBenefitTab === tab.id;
                            return (
                                <button
                                    key={tab.id}
                                    type="button"
                                    onClick={() => handleSelectBenefitTab(tab.id, false)}
                                    className={`text-left p-3.5 rounded-2xl border-2 transition-all cursor-pointer flex flex-col justify-between ${
                                        isTabActive
                                            ? 'border-primary bg-primary text-white shadow-md ring-4 ring-primary/15 scale-[1.01]'
                                            : 'border-ink-300 bg-surface text-ink-800 hover:border-primary/50 hover:shadow-xs'
                                    }`}
                                >
                                    <div className="flex items-center justify-between gap-2 mb-1.5">
                                        <span
                                            className={`material-symbols-outlined text-xl ${
                                                isTabActive ? 'text-amber-300 fill-icon' : 'text-primary'
                                            }`}
                                        >
                                            {tab.icon}
                                        </span>
                                        <span
                                            className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                                                isTabActive
                                                    ? 'bg-amber-300 text-amber-950'
                                                    : 'bg-white border border-ink-300 text-ink-800'
                                            }`}
                                        >
                                            {isTabActive ? 'Aktif' : tab.count}
                                        </span>
                                    </div>
                                    <div>
                                        <p className="font-extrabold text-xs leading-snug">{tab.label}</p>
                                        <p
                                            className={`text-[10.5px] mt-0.5 ${
                                                isTabActive ? 'text-white/90' : 'text-ink-600 font-medium'
                                            }`}
                                        >
                                            {tab.sub}
                                        </p>
                                    </div>
                                </button>
                            );
                        })}
                    </div>

                    <div className="mb-6 px-4 py-2.5 rounded-2xl bg-primary/8 border border-primary/20 flex items-center justify-between gap-3">
                        <div className="flex items-center gap-2 text-xs font-bold text-ink-900">
                            <span className="w-2.5 h-2.5 rounded-full bg-primary animate-pulse" />
                            <span>
                                Menu yang sedang dibuka:{' '}
                                <strong className="text-primary">
                                    {activeBenefitTab === 'seo'
                                        ? '1. Modul & Tools SEO Toko'
                                        : activeBenefitTab === 'ads'
                                          ? '2. Bank Template Iklan & Copywriting'
                                          : activeBenefitTab === 'vouchers'
                                            ? '3. Kode Voucher Digital Mitra'
                                            : activeBenefitTab === 'buahtangan'
                                              ? '4. Katalog Klaim Buah Tangan'
                                              : '5. Layanan Konsultasi CS & Audit Toko Tim Ahli'}
                                </strong>
                            </span>
                        </div>
                        <span className="text-[11px] font-bold text-ink-500 hidden sm:inline">
                            Klik tab di atas untuk berpindah konten
                        </span>
                    </div>

                    {activeBenefitTab === 'seo' && (
                        <div className="space-y-8">
                            <div className="relative">
                                {currentLevel < 1 && (
                                    <div className="mb-4 p-4 rounded-2xl bg-amber-50 border border-amber-300 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                                        <div className="flex items-center gap-2.5">
                                            <span className="material-symbols-outlined text-amber-700">lock</span>
                                            <p className="text-xs font-bold text-amber-950">
                                                Anda sedang melihat mode preview. Aktifkan minimal <strong>Paket Ningrat (Rp 29.000)</strong> untuk membuka penuh modul SEO &amp; menyimpan optimasi toko.
                                            </p>
                                        </div>
                                        <button
                                            type="button"
                                            onClick={() => handleSubscribe('ningrat_monthly', false)}
                                            className="px-3.5 py-2 rounded-xl bg-primary text-white text-xs font-extrabold shrink-0"
                                        >
                                            Aktifkan Ningrat
                                        </button>
                                    </div>
                                )}

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    <div className="space-y-3.5">
                                        <div className="flex items-center gap-2">
                                            <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-900 text-[10px] font-extrabold uppercase">
                                                Level 1 • Paket Ningrat+
                                            </span>
                                            {currentLevel >= 1 && (
                                                <span className="text-[11px] font-bold text-emerald-700 flex items-center gap-1">
                                                    <span className="material-symbols-outlined text-sm">check_circle</span>
                                                    Terbuka
                                                </span>
                                            )}
                                        </div>
                                        <h3 className="font-display font-bold text-lg text-ink-900">
                                            Checklist 5 Faktor Penentu Urutan Pencarian Toko
                                        </h3>
                                        <p className="text-xs text-ink-600 leading-relaxed">
                                            Terapkan 5 langkah berikut pada profil toko Anda agar mudah ditemukan ketika pengguna mencari kuliner per kota:
                                        </p>

                                        {[
                                            {
                                                step: '1',
                                                title: 'Format Nama: [Menu Utama] + [Nama Toko] + [Kota]',
                                                good: 'Contoh: "Gudeg Koyor Mbak Tum Semarang"',
                                                desc: 'Pengguna mencari berdasarkan jenis makanan dan nama kota.',
                                            },
                                            {
                                                step: '2',
                                                title: 'Deskripsi Minimal 80 Karakter',
                                                good: 'Sebutkan bahan utama, cita rasa kuah/bumbu, dan lauk pendamping.',
                                                desc: 'Deskripsi yang lengkap membantu mesin pencari mencocokkan menu Anda.',
                                            },
                                            {
                                                step: '3',
                                                title: 'Lengkapi Minimal 3 Daftar Menu & Harga',
                                                good: 'Cantumkan menu utama, paket komplit, dan paket oleh-oleh.',
                                                desc: 'Kejelasan harga meningkatkan konversi kunjungan ke toko.',
                                            },
                                            {
                                                step: '4',
                                                title: 'Aktifkan Kontak WhatsApp & Tag Kategori',
                                                good: 'Pilih tag yang sesuai (Halal, Kuliner Malam, Legendaris).',
                                                desc: 'Memudahkan toko muncul saat pengguna menekan filter kategori.',
                                            },
                                            {
                                                step: '5',
                                                title: 'Balas Ulasan Pelanggan Secara Rutin',
                                                good: 'Gunakan fitur Balasan Pemilik Toko pada kolom review.',
                                                desc: 'Toko yang responsif mendapat prioritas skor kepercayaan.',
                                            },
                                        ].map((item) => (
                                            <div key={item.step} className="p-3.5 rounded-2xl border border-ink-200 bg-background-light">
                                                <div className="flex items-center gap-2 mb-1">
                                                    <span className="w-5 h-5 rounded-full bg-primary text-white text-[11px] font-bold flex items-center justify-center shrink-0">
                                                        {item.step}
                                                    </span>
                                                    <h4 className="font-bold text-xs text-ink-900">{item.title}</h4>
                                                </div>
                                                <p className="text-xs text-ink-600">{item.desc}</p>
                                                <p className="text-[11px] text-emerald-700 font-semibold mt-1">{item.good}</p>
                                            </div>
                                        ))}
                                    </div>

                                    <div id="kalkulator-seo-toko" className="bg-background-light rounded-2xl border border-ink-300 p-5 flex flex-col justify-between scroll-mt-24">
                                        <div>
                                            <div className="flex items-center justify-between mb-3">
                                                <div>
                                                    <div className="flex flex-wrap items-center gap-1.5 mb-0.5">
                                                        <span className="text-[10px] font-extrabold uppercase tracking-wider text-primary">
                                                            Alat Audit Interaktif (Level 1)
                                                        </span>
                                                        {selectedSeoSpot && (
                                                            <span
                                                                className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                                                                    isSeoModifiedFromSpot
                                                                        ? 'bg-amber-100 text-amber-800'
                                                                        : 'bg-emerald-100 text-emerald-800'
                                                                }`}
                                                            >
                                                                {isSeoModifiedFromSpot ? 'Mode Simulasi' : 'Data Asli Toko'}
                                                            </span>
                                                        )}
                                                    </div>
                                                    <h4 className="font-display font-bold text-base text-ink-900">
                                                        Kalkulator Skor SEO Toko
                                                    </h4>
                                                </div>
                                                <span
                                                    className={`text-2xl font-extrabold ${
                                                        simulatedSeoScore >= 85
                                                            ? 'text-emerald-600'
                                                            : simulatedSeoScore >= 60
                                                              ? 'text-amber-600'
                                                              : 'text-red-600'
                                                    }`}
                                                >
                                                    {simulatedSeoScore}/100
                                                </span>
                                            </div>

                                            {merchantSpots.length > 0 && (
                                                <div className="mb-3 p-2.5 rounded-xl bg-surface border border-ink-200 flex flex-wrap items-center justify-between gap-2">
                                                    <div className="flex-1 min-w-[180px]">
                                                        <label className="block text-[10px] font-extrabold uppercase tracking-wider text-ink-500 mb-1">
                                                            Audit Toko Anda
                                                        </label>
                                                        <select
                                                            value={selectedSeoSpot?.id ?? ''}
                                                            onChange={(e) => {
                                                                const spot = merchantSpots.find(
                                                                    (s) => s.id === Number(e.target.value)
                                                                );
                                                                if (spot) loadSpotIntoSeoCalculator(spot);
                                                            }}
                                                            className="w-full px-2.5 py-1.5 rounded-lg border border-ink-300 bg-background-light text-xs font-bold text-ink-900"
                                                        >
                                                            {merchantSpots.map((spot) => (
                                                                <option key={spot.id} value={spot.id}>
                                                                    {spot.name} ({spot.menu_count} menu)
                                                                </option>
                                                            ))}
                                                        </select>
                                                    </div>
                                                    {isSeoModifiedFromSpot && selectedSeoSpot && (
                                                        <button
                                                            type="button"
                                                            onClick={() => loadSpotIntoSeoCalculator(selectedSeoSpot)}
                                                            className="px-2.5 py-1.5 rounded-lg bg-ink-100 hover:bg-ink-200 text-ink-700 text-[11px] font-bold transition cursor-pointer self-end"
                                                        >
                                                            Reset ke Data Toko
                                                        </button>
                                                    )}
                                                </div>
                                            )}

                                            <div className="w-full h-2.5 rounded-full bg-ink-200 overflow-hidden mb-4">
                                                <div
                                                    className={`h-full transition-all duration-300 ${
                                                        simulatedSeoScore >= 85
                                                            ? 'bg-emerald-500'
                                                            : simulatedSeoScore >= 60
                                                              ? 'bg-amber-500'
                                                              : 'bg-red-500'
                                                    }`}
                                                    style={{ width: `${simulatedSeoScore}%` }}
                                                />
                                            </div>

                                            <div className="space-y-3 text-xs">
                                                <div>
                                                    <label className="block font-bold text-ink-700 mb-1">Nama Toko &amp; Kota</label>
                                                    <input
                                                        type="text"
                                                        value={seoSimName}
                                                        onChange={(e) => setSeoSimName(e.target.value)}
                                                        className="w-full px-3 py-2 rounded-xl border border-ink-300 bg-surface text-xs"
                                                    />
                                                </div>
                                                <div>
                                                    <label className="block font-bold text-ink-700 mb-1">
                                                        Deskripsi Menu ({seoSimDesc.length} karakter)
                                                    </label>
                                                    <textarea
                                                        rows={3}
                                                        value={seoSimDesc}
                                                        onChange={(e) => setSeoSimDesc(e.target.value)}
                                                        className="w-full px-3 py-2 rounded-xl border border-ink-300 bg-surface text-xs"
                                                    />
                                                </div>
                                                <div className="grid grid-cols-3 gap-2">
                                                    <div className="p-2 rounded-xl bg-surface border border-ink-200">
                                                        <label className="block text-[10px] font-bold text-ink-600 mb-1">Jumlah Menu</label>
                                                        <input
                                                            type="number"
                                                            min={0}
                                                            max={10}
                                                            value={seoSimMenuCount}
                                                            onChange={(e) => setSeoSimMenuCount(Number(e.target.value))}
                                                            className="w-full px-2 py-1 rounded border border-ink-300 text-xs font-bold"
                                                        />
                                                    </div>
                                                    <label className="p-2 rounded-xl bg-surface border border-ink-200 flex items-center gap-1.5 cursor-pointer">
                                                        <input
                                                            type="checkbox"
                                                            checked={seoSimHasWa}
                                                            onChange={(e) => setSeoSimHasWa(e.target.checked)}
                                                        />
                                                        <span className="text-[11px] font-bold text-ink-700">Kontak WA</span>
                                                    </label>
                                                    <label className="p-2 rounded-xl bg-surface border border-ink-200 flex items-center gap-1.5 cursor-pointer">
                                                        <input
                                                            type="checkbox"
                                                            checked={seoSimReplyReviews}
                                                            onChange={(e) => setSeoSimReplyReviews(e.target.checked)}
                                                        />
                                                        <span className="text-[11px] font-bold text-ink-700">Balas Ulasan</span>
                                                    </label>
                                                </div>
                                            </div>

                                            <div className="mt-4 space-y-2">
                                                {seoChecks.map((chk, idx) => (
                                                    <div
                                                        key={idx}
                                                        className={`p-2.5 rounded-xl border text-xs flex items-start gap-2 ${
                                                            chk.passed
                                                                ? 'bg-emerald-50/70 border-emerald-200 text-emerald-950'
                                                                : 'bg-red-50/70 border-red-200 text-red-950'
                                                        }`}
                                                    >
                                                        <span
                                                            className={`material-symbols-outlined text-sm shrink-0 ${
                                                                chk.passed ? 'text-emerald-600' : 'text-red-500'
                                                            }`}
                                                        >
                                                            {chk.passed ? 'check_circle' : 'error'}
                                                        </span>
                                                        <div className="flex-1">
                                                            <div className="flex justify-between font-bold">
                                                                <span>{chk.title}</span>
                                                                <span>+{chk.weight}</span>
                                                            </div>
                                                            {!chk.passed && (
                                                                <p className="text-[11px] text-red-700 mt-0.5">{chk.advice}</p>
                                                            )}
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>

                                        {(user?.role === 'merchant' || embeddedInMerchant) && (
                                            <div className="mt-4 flex flex-col sm:flex-row gap-2">
                                                {selectedSeoSpot && currentLevel >= 1 && (
                                                    <button
                                                        type="button"
                                                        onClick={handleApplySeoToShop}
                                                        disabled={seoSaving || !seoSimName.trim() || !seoSimDesc.trim()}
                                                        className="flex-1 py-2.5 px-3 rounded-xl bg-primary hover:bg-primary/90 disabled:opacity-50 text-white font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer transition"
                                                    >
                                                        <span className="material-symbols-outlined text-sm">save</span>
                                                        {seoSaving ? 'Menyimpan...' : 'Simpan Nama & Deskripsi ke Toko'}
                                                    </button>
                                                )}
                                                <Link
                                                    href="/merchant/shops"
                                                    className={`${
                                                        selectedSeoSpot && currentLevel >= 1
                                                            ? 'px-3.5 bg-surface border border-ink-300 text-ink-800 hover:bg-ink-100'
                                                            : 'w-full bg-primary text-white'
                                                    } py-2.5 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 transition`}
                                                >
                                                    {selectedSeoSpot && currentLevel >= 1
                                                        ? 'Edit Menu & WA'
                                                        : 'Terapkan ke Toko Saya'}
                                                </Link>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>

                            <div className="rounded-3xl border-2 border-emerald-600/30 bg-emerald-50/30 p-6 relative overflow-hidden">
                                <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                                    <div>
                                        <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-900 text-[10px] font-extrabold uppercase">
                                            Level 2 • Eksklusif Juragan &amp; Sultan
                                        </span>
                                        <h3 className="font-display text-lg font-extrabold text-ink-900 mt-1">
                                            Riset Kata Kunci &amp; Tren Pencarian Kuliner Jawa Tengah
                                        </h3>
                                        <p className="text-xs text-ink-600">
                                            Data kata kunci yang paling banyak dicari pengguna beserta jam ramai pencarian di setiap kota.
                                        </p>
                                    </div>
                                    {currentLevel >= 2 ? (
                                        <span className="px-3 py-1 rounded-full bg-emerald-600 text-white text-xs font-extrabold flex items-center gap-1">
                                            <span className="material-symbols-outlined text-sm">lock_open</span>
                                            Aktif di Tier Anda
                                        </span>
                                    ) : (
                                        <button
                                            type="button"
                                            onClick={() => handleSubscribe('juragan_quarterly', false)}
                                            className="px-3.5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-extrabold flex items-center gap-1.5 shadow-sm"
                                        >
                                            <span className="material-symbols-outlined text-sm">lock</span>
                                            Buka dengan Paket Juragan (Rp 69.000)
                                        </button>
                                    )}
                                </div>

                                {currentLevel >= 2 ? (
                                    <div className="space-y-4">
                                        <div className="flex flex-wrap gap-2">
                                            {Object.keys(cityKeywordsData).map((city) => (
                                                <button
                                                    key={city}
                                                    type="button"
                                                    onClick={() => setSelectedCityKeyword(city)}
                                                    className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                                                        selectedCityKeyword === city
                                                            ? 'bg-emerald-700 text-white'
                                                            : 'bg-white border border-ink-200 text-ink-700 hover:border-emerald-500'
                                                    }`}
                                                >
                                                    {city}
                                                </button>
                                            ))}
                                        </div>

                                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                            {cityKeywordsData[selectedCityKeyword].map((kw, i) => (
                                                <div
                                                    key={i}
                                                    className="bg-white rounded-2xl p-4 border border-emerald-200 flex flex-col justify-between shadow-sm"
                                                >
                                                    <div>
                                                        <div className="flex items-center justify-between gap-2 mb-2">
                                                            <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded bg-emerald-100 text-emerald-800">
                                                                {kw.volume}
                                                            </span>
                                                            <span className="text-[10px] font-bold text-ink-500">
                                                                {kw.peakHour}
                                                            </span>
                                                        </div>
                                                        <p className="font-mono text-xs font-extrabold text-ink-900 mb-1">
                                                            "{kw.keyword}"
                                                        </p>
                                                        <p className="text-[11px] text-ink-500 mb-2">
                                                            Target: <strong>{kw.intent}</strong>
                                                        </p>
                                                        <div className="p-2.5 rounded-xl bg-ink-50 border border-ink-200 text-[11px] text-ink-700">
                                                            <span className="text-[10px] font-bold text-primary block">
                                                                Rekomendasi Judul Toko:
                                                            </span>
                                                            {kw.sampleTitle}
                                                        </div>
                                                    </div>
                                                    <button
                                                        type="button"
                                                        onClick={() => {
                                                            setSeoSimName(kw.sampleTitle);
                                                            document
                                                                .getElementById('kalkulator-seo-toko')
                                                                ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                                                        }}
                                                        className="mt-3 w-full py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs transition cursor-pointer"
                                                    >
                                                        Uji di Kalkulator SEO
                                                    </button>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                ) : (
                                    <div className="p-6 rounded-2xl bg-white/80 border border-emerald-200 text-center space-y-2">
                                        <span className="material-symbols-outlined text-3xl text-emerald-700">lock</span>
                                        <p className="text-sm font-bold text-ink-900">Modul Riset Kata Kunci Lokal Terkunci</p>
                                        <p className="text-xs text-ink-600 max-w-lg mx-auto">
                                            Tingkatkan ke <strong>Paket Juragan (3 Bulan)</strong> atau <strong>Sultan (12 Bulan)</strong> untuk melihat daftar kata kunci berpotensi tinggi di Semarang, Solo, Magelang, Salatiga, Kudus, dan Pekalongan.
                                        </p>
                                    </div>
                                )}
                            </div>
                        </div>
                    )}

                    {activeBenefitTab === 'ads' && (
                        <div className="space-y-6">
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                                <div>
                                    <h3 className="font-display font-bold text-lg text-ink-900">
                                        Bank Template Copywriting &amp; Script Promosi Siap Pakai
                                    </h3>
                                    <p className="text-xs text-ink-600">
                                        Salin teks promosi sesuai level tier Anda untuk WhatsApp, Instagram, Reels/TikTok, hingga penawaran rombongan.
                                    </p>
                                </div>
                                <span className="px-3 py-1.5 rounded-xl bg-primary/10 text-primary text-xs font-extrabold">
                                    Terbuka: {adTemplatesBank.filter((t) => currentLevel >= t.minLevel).length} dari{' '}
                                    {adTemplatesBank.length} Template
                                </span>
                            </div>

                            <div className="flex flex-wrap gap-2">
                                {[
                                    { lvl: 0 as const, label: `Semua Template (${adTemplatesBank.length})` },
                                    { lvl: 1 as const, label: 'Level 1 • Ningrat (4)' },
                                    { lvl: 2 as const, label: 'Level 2 • Juragan (4)' },
                                    { lvl: 3 as const, label: 'Level 3 • Sultan VIP (2)' },
                                ].map((f) => {
                                    const isFilterActive = adFilterLevel === f.lvl;
                                    return (
                                        <button
                                            key={f.lvl}
                                            type="button"
                                            onClick={() => setAdFilterLevel(f.lvl)}
                                            className={`px-3.5 py-2 rounded-xl text-xs font-extrabold transition-all cursor-pointer ${
                                                isFilterActive
                                                    ? 'bg-primary text-white shadow-sm ring-2 ring-primary/25'
                                                    : 'bg-ink-100 text-ink-600 hover:bg-ink-200'
                                            }`}
                                        >
                                            {f.label}
                                        </button>
                                    );
                                })}
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                {adTemplatesBank
                                    .filter((tpl) => adFilterLevel === 0 || tpl.minLevel === adFilterLevel)
                                    .map((tpl) => {
                                        const unlocked = currentLevel >= tpl.minLevel;
                                        const requiredPlanKey: PlanKey =
                                            tpl.minLevel === 3
                                                ? 'sultan_yearly'
                                                : tpl.minLevel === 2
                                                  ? 'juragan_quarterly'
                                                  : 'ningrat_monthly';

                                        return (
                                            <div
                                                key={tpl.id}
                                                className={`p-5 rounded-2xl border flex flex-col justify-between transition-all ${
                                                    unlocked
                                                        ? 'border-ink-300 bg-surface shadow-sm'
                                                        : 'border-ink-200 bg-ink-50/70 opacity-90'
                                                }`}
                                            >
                                                <div>
                                                    <div className="flex items-center justify-between gap-2 mb-2">
                                                        <span className="px-2.5 py-0.5 rounded-full bg-primary/10 text-primary text-[10px] font-extrabold uppercase">
                                                            {tpl.channel}
                                                        </span>
                                                        <span
                                                            className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold ${
                                                                tpl.minLevel === 3
                                                                    ? 'bg-amber-900 text-amber-100'
                                                                    : tpl.minLevel === 2
                                                                      ? 'bg-emerald-100 text-emerald-800'
                                                                      : 'bg-amber-100 text-amber-900'
                                                            }`}
                                                        >
                                                            Level {tpl.minLevel} • {tpl.tierBadge}
                                                        </span>
                                                    </div>
                                                    <h4 className="font-bold text-sm text-ink-900">{tpl.title}</h4>
                                                    <p className="text-[11px] text-ink-500 mt-0.5 mb-3">{tpl.purpose}</p>

                                                    {unlocked ? (
                                                        <pre className="whitespace-pre-wrap font-sans text-xs text-ink-700 leading-relaxed bg-background-light p-3.5 rounded-xl border border-ink-200">
                                                            {tpl.text}
                                                        </pre>
                                                    ) : (
                                                        <div className="p-4 rounded-xl bg-white border border-dashed border-ink-300 text-center space-y-1.5">
                                                            <span className="material-symbols-outlined text-amber-700 text-xl">lock</span>
                                                            <p className="text-xs font-bold text-ink-800">
                                                                Template Eksklusif Member {tpl.tierBadge}
                                                            </p>
                                                            <p className="text-[11px] text-ink-500">
                                                                Aktifkan paket {tpl.tierBadge} untuk menyalin script promosi ini.
                                                            </p>
                                                        </div>
                                                    )}
                                                </div>

                                                <div className="mt-4 pt-3 border-t border-ink-200">
                                                    {unlocked ? (
                                                        <button
                                                            type="button"
                                                            onClick={() => handleCopyText(tpl.text, tpl.id)}
                                                            className="w-full py-2.5 rounded-xl bg-ink-900 hover:bg-ink-800 text-white font-bold text-xs flex items-center justify-center gap-1.5 transition cursor-pointer"
                                                        >
                                                            <span className="material-symbols-outlined text-sm">
                                                                {copiedCode === tpl.id ? 'check' : 'content_copy'}
                                                            </span>
                                                            {copiedCode === tpl.id ? 'Teks Berhasil Disalin!' : 'Salin Template Teks'}
                                                        </button>
                                                    ) : (
                                                        <button
                                                            type="button"
                                                            onClick={() => handleSubscribe(requiredPlanKey, false)}
                                                            className="w-full py-2.5 rounded-xl bg-amber-100 hover:bg-amber-200 text-amber-950 font-extrabold text-xs flex items-center justify-center gap-1.5 transition cursor-pointer"
                                                        >
                                                            <span className="material-symbols-outlined text-sm">lock_open</span>
                                                            Buka dengan Paket {tpl.tierBadge}
                                                        </button>
                                                    )}
                                                </div>
                                            </div>
                                        );
                                    })}
                            </div>
                        </div>
                    )}

                    {activeBenefitTab === 'vouchers' && (
                        <div className="space-y-6">
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                                <div>
                                    <h3 className="font-display font-bold text-lg text-ink-900">
                                        Kode Voucher Digital Mitra JAVAFood
                                    </h3>
                                    <p className="text-xs text-ink-600">
                                        Salin kode voucher sesuai tier Anda dan tunjukkan saat memesan di mitra kuliner atau klaim promosi toko.
                                    </p>
                                </div>
                                <span className="px-3 py-1.5 rounded-xl bg-emerald-100 text-emerald-900 text-xs font-extrabold">
                                    Voucher Aktif Anda: {memberVouchers.filter((v) => currentLevel >= v.minLevel).length} dari{' '}
                                    {memberVouchers.length}
                                </span>
                            </div>

                            <div className="flex flex-wrap gap-2">
                                {[
                                    { lvl: 0 as const, label: `Semua Voucher (${memberVouchers.length})` },
                                    { lvl: 1 as const, label: 'Level 1 • Ningrat (2)' },
                                    { lvl: 2 as const, label: 'Level 2 • Juragan (2)' },
                                    { lvl: 3 as const, label: 'Level 3 • Sultan VIP (2)' },
                                ].map((f) => {
                                    const isFilterActive = voucherFilterLevel === f.lvl;
                                    return (
                                        <button
                                            key={f.lvl}
                                            type="button"
                                            onClick={() => setVoucherFilterLevel(f.lvl)}
                                            className={`px-3.5 py-2 rounded-xl text-xs font-extrabold transition-all cursor-pointer ${
                                                isFilterActive
                                                    ? 'bg-primary text-white shadow-sm ring-2 ring-primary/25'
                                                    : 'bg-ink-100 text-ink-600 hover:bg-ink-200'
                                            }`}
                                        >
                                            {f.label}
                                        </button>
                                    );
                                })}
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                                {memberVouchers
                                    .filter((v) => voucherFilterLevel === 0 || v.minLevel === voucherFilterLevel)
                                    .map((v) => {
                                        const unlocked = currentLevel >= v.minLevel;
                                        const targetPlan: PlanKey =
                                            v.minLevel === 3
                                                ? 'sultan_yearly'
                                                : v.minLevel === 2
                                                  ? 'juragan_quarterly'
                                                  : 'ningrat_monthly';

                                        return (
                                            <div
                                                key={v.id}
                                                className={`rounded-2xl border-2 p-5 flex flex-col justify-between transition-all ${
                                                    unlocked
                                                        ? 'border-primary/40 bg-linear-to-b from-amber-50/50 to-surface shadow-sm'
                                                        : 'border-ink-200 bg-ink-50/60'
                                                }`}
                                            >
                                                <div>
                                                    <div className="flex items-center justify-between gap-2 mb-2">
                                                        <span className="px-2.5 py-0.5 rounded-full bg-primary text-white text-[10px] font-extrabold">
                                                            {v.discountLabel}
                                                        </span>
                                                        <span className="text-[10px] font-extrabold uppercase text-ink-500">
                                                            Tier {v.tierName}
                                                        </span>
                                                    </div>
                                                    <h4 className="font-display font-bold text-sm text-ink-900">{v.title}</h4>
                                                    <p className="text-xs text-ink-600 mt-1 leading-relaxed">{v.validFor}</p>
                                                    <p className="text-[11.5px] text-ink-600 mt-1">{v.terms}</p>
                                                </div>

                                                <div className="mt-4 pt-3 border-t border-ink-200">
                                                    {unlocked ? (
                                                        <div className="space-y-2">
                                                            <div className="px-3 py-2 rounded-xl bg-white border border-dashed border-primary flex items-center justify-between">
                                                                <span className="text-[10px] text-ink-600 font-extrabold uppercase">
                                                                    KODE:
                                                                </span>
                                                                <span className="font-mono font-black text-sm text-primary tracking-wider">
                                                                    {v.code}
                                                                </span>
                                                            </div>
                                                            <button
                                                                type="button"
                                                                onClick={() => handleCopyText(v.code, v.id)}
                                                                className="w-full py-2 rounded-xl bg-primary hover:bg-primary/90 text-white font-extrabold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                                                            >
                                                                <span className="material-symbols-outlined text-sm">
                                                                    {copiedCode === v.id ? 'check' : 'content_copy'}
                                                                </span>
                                                                {copiedCode === v.id ? 'Kode Tersalin!' : 'Salin Kode Voucher'}
                                                            </button>
                                                        </div>
                                                    ) : (
                                                        <button
                                                            type="button"
                                                            onClick={() => handleSubscribe(targetPlan, false)}
                                                            className="w-full py-2.5 rounded-xl bg-ink-200 hover:bg-amber-200 text-ink-800 font-bold text-xs flex items-center justify-center gap-1.5 transition cursor-pointer"
                                                        >
                                                            <span className="material-symbols-outlined text-sm">lock</span>
                                                            Buka di Paket {v.tierName}
                                                        </button>
                                                    )}
                                                </div>
                                            </div>
                                        );
                                    })}
                            </div>
                        </div>
                    )}

                    {activeBenefitTab === 'buahtangan' && (
                        <div className="space-y-6">
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                                <div>
                                    <h3 className="font-display font-bold text-lg text-ink-900">
                                        Katalog Klaim Buah Tangan Khas Jawa
                                    </h3>
                                    <p className="text-xs text-ink-600">
                                        Member Ningrat membuka 2 pilihan bulan pertama; Member Juragan &amp; Sultan membuka seluruh 4 katalog buah tangan.
                                    </p>
                                </div>
                                <div className="px-3.5 py-2 rounded-xl bg-amber-100 border border-amber-300 text-amber-950 text-xs font-bold">
                                    Durasi Aktif Anda: <strong>{streakMonths || 0} Bulan</strong>
                                </div>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                                {buahTanganCatalog.map((item) => {
                                    const alreadyClaimed =
                                        Array.isArray(claims) && claims.some((c: any) => c.item_id === item.id);
                                    const eligible = isAdmin || (isPaid && (streakMonths || 0) >= item.minMonths);

                                    return (
                                        <div
                                            key={item.id}
                                            className="rounded-3xl bg-background-light border border-ink-300 overflow-hidden shadow-sm flex flex-col sm:flex-row"
                                        >
                                            <div className="sm:w-44 h-44 sm:h-auto relative bg-ink-200 shrink-0">
                                                <img src={item.image} alt={item.name} className="w-full h-full object-cover" />
                                                <span className="absolute top-3 left-3 px-2.5 py-0.5 rounded-full bg-black/75 text-amber-300 text-[10px] font-bold">
                                                    {item.badge}
                                                </span>
                                            </div>
                                            <div className="p-5 flex-1 flex flex-col justify-between">
                                                <div>
                                                    <div className="flex items-center justify-between gap-2 mb-1">
                                                        <span className="text-[11px] font-bold text-primary">
                                                            {item.requiredTierLabel}
                                                        </span>
                                                        <span className="text-[11px] font-bold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded">
                                                            {item.valueLabel}
                                                        </span>
                                                    </div>
                                                    <h4 className="font-display text-base font-bold text-ink-900 leading-snug">
                                                        {item.name}
                                                    </h4>
                                                    <p className="text-xs text-ink-500 mt-1 leading-relaxed">{item.description}</p>
                                                </div>

                                                <div className="mt-4 pt-3 border-t border-ink-200">
                                                    {alreadyClaimed ? (
                                                        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700">
                                                            <span className="material-symbols-outlined text-base">task_alt</span>
                                                            Sudah Diklaim (Cek Bukti di Notifikasi)
                                                        </span>
                                                    ) : eligible ? (
                                                        <button
                                                            type="button"
                                                            onClick={() => openClaimModal(item)}
                                                            className="w-full py-2.5 px-4 rounded-xl bg-primary hover:bg-primary/90 text-white font-bold text-xs transition-all cursor-pointer"
                                                        >
                                                            Klaim Buah Tangan Sekarang
                                                        </button>
                                                    ) : (
                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                handleSubscribe(
                                                                    item.minMonths === 1 ? 'ningrat_monthly' : 'juragan_quarterly',
                                                                    false
                                                                )
                                                            }
                                                            className="w-full py-2.5 px-4 rounded-xl bg-amber-100 hover:bg-amber-200 text-amber-900 font-bold text-xs transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                                                        >
                                                            <span className="material-symbols-outlined text-sm">lock</span>
                                                            {isPaid
                                                                ? 'Upgrade ke Juragan / Sultan untuk Membuka'
                                                                : `Buka dengan Paket ${item.minMonths === 1 ? 'Ningrat' : 'Juragan'}`}
                                                        </button>
                                                    )}
                                                </div>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    )}

                    {activeBenefitTab === 'vip' && (
                        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                            <div className="lg:col-span-5 bg-primary rounded-3xl p-6 text-white flex flex-col justify-between">
                                <div className="space-y-3">
                                    <span className="inline-block px-3 py-0.5 rounded-full bg-amber-300 text-amber-950 text-[10px] font-extrabold uppercase">
                                        {isEffectivePaid ? 'Jalur Prioritas Member Aktif' : 'Kuota Gratis: 3 Pesan/Hari'}
                                    </span>
                                    <h3 className="font-display text-xl font-bold">Layanan Konsultasi CS 24/7</h3>
                                    <p className="text-xs text-white/85 leading-relaxed">
                                        {isEffectivePaid
                                            ? 'Sebagai member aktif / Admin, Anda bebas berkonsultasi tanpa batas kuota harian mengenai rekomendasi kuliner, reservasi tempat, maupun optimasi toko.'
                                            : 'Tingkatkan ke Paket Ningrat, Juragan, atau Sultan untuk membuka chat CS 24/7 tanpa batas harian.'}
                                    </p>
                                </div>

                                <div className="space-y-2.5 mt-6">
                                    <button
                                        type="button"
                                        onClick={openLiveChat}
                                        className="w-full py-2.5 rounded-xl bg-amber-300 hover:bg-amber-200 text-amber-950 font-extrabold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                                    >
                                        <span className="material-symbols-outlined text-base">forum</span>
                                        Buka Live Chat Prioritas
                                    </button>
                                    <a
                                        href="https://wa.me/6281575885658?text=Halo%20Tim%20JAVAFood%2C%20saya%20ingin%20berkonsultasi..."
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="w-full py-2.5 rounded-xl bg-[#25D366] hover:bg-[#20bd5a] text-white font-extrabold text-xs flex items-center justify-center gap-1.5"
                                    >
                                        <WhatsAppIcon size={15} />
                                        Hubungi WhatsApp CS Resmi
                                    </a>
                                </div>
                            </div>

                            <div className="lg:col-span-7 rounded-3xl border-2 border-amber-400 bg-amber-50/40 p-6">
                                <div className="flex items-center justify-between gap-2 mb-3">
                                    <span className="px-2.5 py-0.5 rounded-full bg-amber-900 text-amber-100 text-[10px] font-extrabold uppercase">
                                        Level 3 • Eksklusif VIP Sultan
                                    </span>
                                    {currentLevel === 3 && (
                                        <span className="text-xs font-extrabold text-emerald-700 flex items-center gap-1">
                                            <span className="material-symbols-outlined text-sm">verified</span>
                                            Hak Istimewa Aktif
                                        </span>
                                    )}
                                </div>

                                <h3 className="font-display text-lg font-extrabold text-ink-900">
                                    Permintaan Audit Toko &amp; Menu oleh Tim Ahli JAVAFood
                                </h3>
                                <p className="text-xs text-ink-600 mt-1 mb-4">
                                    Khusus member <strong>Sultan (12 Bulan)</strong>: ajukan peninjauan langsung untuk toko atau bisnis kuliner Anda. Tim kami akan mengecek susunan kata kunci, daya tarik foto menu, dan memberikan rekomendasi peningkatan kunjungan.
                                </p>

                                {currentLevel === 3 ? (
                                    <form onSubmit={submitSultanAudit} className="space-y-3 bg-white p-4 rounded-2xl border border-amber-200">
                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                            <div>
                                                <label className="block text-xs font-bold text-ink-700 mb-1">
                                                    Nama Toko / Kuliner
                                                </label>
                                                <input
                                                    type="text"
                                                    required
                                                    placeholder="Contoh: Gudeg Mercon Bu Sari"
                                                    value={auditShopName}
                                                    onChange={(e) => setAuditShopName(e.target.value)}
                                                    className="w-full px-3 py-2 rounded-xl border border-ink-300 text-xs"
                                                />
                                            </div>
                                            <div>
                                                <label className="block text-xs font-bold text-ink-700 mb-1">Kota Lokasi</label>
                                                <input
                                                    type="text"
                                                    required
                                                    value={auditCity}
                                                    onChange={(e) => setAuditCity(e.target.value)}
                                                    className="w-full px-3 py-2 rounded-xl border border-ink-300 text-xs"
                                                />
                                            </div>
                                        </div>
                                        <div>
                                            <label className="block text-xs font-bold text-ink-700 mb-1">
                                                Fokus Optimasi yang Diinginkan
                                            </label>
                                            <input
                                                type="text"
                                                required
                                                value={auditGoal}
                                                onChange={(e) => setAuditGoal(e.target.value)}
                                                className="w-full px-3 py-2 rounded-xl border border-ink-300 text-xs"
                                            />
                                        </div>
                                        <button
                                            type="submit"
                                            disabled={auditForm.processing}
                                            className="w-full py-2.5 rounded-xl bg-amber-900 hover:bg-amber-950 text-amber-100 font-extrabold text-xs transition cursor-pointer"
                                        >
                                            Kirim Permintaan Audit VIP Sultan
                                        </button>
                                    </form>
                                ) : (
                                    <div className="p-5 rounded-2xl bg-white border border-amber-200 text-center space-y-2.5">
                                        <span className="material-symbols-outlined text-3xl text-amber-700">diamond</span>
                                        <p className="text-xs font-bold text-ink-900">Fitur Audit Langsung Tim Ahli Terkunci</p>
                                        <p className="text-xs text-ink-500 max-w-md mx-auto">
                                            Tingkatkan ke <strong>Paket Sultan (12 Bulan)</strong> untuk mendapatkan layanan bedah SEO toko, kurasi menu, dan tanda terima audit resmi dari Tim Ahli JAVAFood.
                                        </p>
                                        <button
                                            type="button"
                                            onClick={() => handleSubscribe('sultan_yearly', false)}
                                            className="px-5 py-2.5 rounded-xl bg-amber-900 hover:bg-amber-950 text-amber-100 font-extrabold text-xs transition cursor-pointer"
                                        >
                                            Upgrade ke Paket Sultan (Rp 199.000)
                                        </button>
                                    </div>
                                )}
                            </div>
                        </div>
                    )}
                </section>
            )}
        </>
    );

    return (
        <>
            <Head title={isPaid ? `Member Hub (${activePlanDetails.name}) — JAVAFood` : 'Membership JAVAFood'} />

            {embeddedInMerchant ? (
                <div className="max-w-6xl mx-auto px-4 md:px-8 py-8 space-y-8 text-ink-900">
                    <section className="relative overflow-hidden rounded-3xl p-6 md:p-8 text-white shadow-lg" style={{ background: heroBackground }}>
                        {heroContent}
                    </section>
                    {bodyContent}
                </div>
            ) : (
                <div className="min-h-screen bg-background-light text-ink-900 pb-24">
                    <section className="relative overflow-hidden py-10 px-4 md:px-10 text-white" style={{ background: heroBackground }}>
                        {heroContent}
                    </section>
                    <div className="max-w-6xl mx-auto px-4 md:px-10 mt-8 space-y-10">{bodyContent}</div>
                </div>
            )}

            {claimingItem && (
                <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
                    <div className="bg-surface rounded-3xl max-w-md w-full p-6 border border-ink-300 shadow-2xl">
                        <div className="flex items-center justify-between mb-4">
                            <h3 className="font-display text-lg font-bold text-ink-900">Form Klaim Buah Tangan</h3>
                            <button
                                type="button"
                                onClick={() => setClaimingItem(null)}
                                className="w-8 h-8 rounded-full bg-ink-100 flex items-center justify-center text-ink-600"
                            >
                                <span className="material-symbols-outlined text-lg">close</span>
                            </button>
                        </div>

                        <div className="p-3 rounded-2xl bg-amber-50 border border-amber-200 mb-4">
                            <p className="text-xs font-bold text-amber-950">{claimingItem.name}</p>
                            <p className="text-[11px] text-amber-800 mt-0.5">{claimingItem.valueLabel}</p>
                        </div>

                        <form onSubmit={submitClaim} className="space-y-3">
                            <div>
                                <label className="block text-xs font-bold text-ink-700 mb-1">Nama Penerima</label>
                                <input
                                    type="text"
                                    required
                                    value={claimForm.data.recipient_name}
                                    onChange={(e) => claimForm.setData('recipient_name', e.target.value)}
                                    className="w-full px-3.5 py-2.5 rounded-xl border border-ink-300 text-sm"
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-bold text-ink-700 mb-1">Nomor WhatsApp</label>
                                <input
                                    type="text"
                                    required
                                    value={claimForm.data.phone}
                                    onChange={(e) => claimForm.setData('phone', e.target.value)}
                                    className="w-full px-3.5 py-2.5 rounded-xl border border-ink-300 text-sm"
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-bold text-ink-700 mb-1">Metode Pengambilan</label>
                                <div className="grid grid-cols-2 gap-2">
                                    <button
                                        type="button"
                                        onClick={() => claimForm.setData('delivery_method', 'delivery')}
                                        className={`py-2 px-3 rounded-xl text-xs font-bold border ${
                                            claimForm.data.delivery_method === 'delivery'
                                                ? 'border-primary bg-primary/10 text-primary'
                                                : 'border-ink-300 text-ink-600'
                                        }`}
                                    >
                                        Kirim ke Alamat
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => claimForm.setData('delivery_method', 'pickup')}
                                        className={`py-2 px-3 rounded-xl text-xs font-bold border ${
                                            claimForm.data.delivery_method === 'pickup'
                                                ? 'border-primary bg-primary/10 text-primary'
                                                : 'border-ink-300 text-ink-600'
                                        }`}
                                    >
                                        Ambil di Mitra
                                    </button>
                                </div>
                            </div>
                            <div>
                                <label className="block text-xs font-bold text-ink-700 mb-1">Alamat Lengkap</label>
                                <textarea
                                    rows={2}
                                    required
                                    value={claimForm.data.address}
                                    onChange={(e) => claimForm.setData('address', e.target.value)}
                                    className="w-full px-3.5 py-2 rounded-xl border border-ink-300 text-sm"
                                />
                            </div>
                            <div className="pt-2 flex gap-2">
                                <button
                                    type="submit"
                                    disabled={claimForm.processing}
                                    className="flex-1 py-2.5 rounded-xl bg-primary text-white font-bold text-xs hover:bg-primary/90"
                                >
                                    {claimForm.processing ? 'Memproses...' : 'Kirim Klaim'}
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setClaimingItem(null)}
                                    className="py-2.5 px-4 rounded-xl border border-ink-300 text-ink-600 font-bold text-xs"
                                >
                                    Batal
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            <MembershipCheckoutModal
                isOpen={checkoutModalOpen}
                onClose={() => setCheckoutModalOpen(false)}
                initialPlan={selectedPlan}
                isExtension={checkoutIsExtension}
                userRole={user?.role}
                audienceRole={viewSpace}
                currentTier={userTier}
                currentStreakMonths={streakMonths || 0}
            />
        </>
    );
}
