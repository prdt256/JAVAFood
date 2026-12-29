import React, { useState } from 'react';
import { Head, Link, usePage } from '@inertiajs/react';
import AppLayout from '@/Layouts/AppLayout';
import { WhatsAppIcon, TelegramIcon, ThreadsIcon, InstagramIcon } from '@/Components/BrandIcons';
import { useScrollReveal } from '@/hooks/useScrollReveal';

interface HeritageRealm {
    id: string;
    title: string;
    subtitle: string;
    badge: string;
    filterProvince: string;
    provinces: string;
    flavorProfile: string;
    signatureDishes: string[];
    description: string;
    icon: string;
}

const HERITAGE_REALMS: HeritageRealm[] = [
    {
        id: 'pesisir',
        title: 'Dapur Pesisir & Pantura',
        subtitle: 'Kekuatan Garam, Terasi Rebon & Asap Kayu Jati',
        badge: 'Jalur Pantura & Madura',
        filterProvince: 'Jawa Tengah',
        provinces: 'Cirebon • Tegal • Pekalongan • Semarang • Kudus • Pati • Madura • Tuban',
        flavorProfile: 'Gurih asin tajam, aroma sangrai arang jati, petis kupang pekat, dan cabai rawit melimpah.',
        signatureDishes: [
            'Sate Tegal Batibul Empuk',
            'Sego Gandul Khas Pati',
            'Mangut Manyung Asap Kuah Pedas',
            'Bebek Sinjay Bumbu Hitam Madura',
            'Lontong Kupang Sidoarjo',
            'Nasi Megono Daun Nangka Pekalongan',
        ],
        description:
            'Lahir dari dinamika pelabuhan dagang rempah dunia sepanjang pesisir utara Jawa. Karakter masakannya lugas, berani bermain asin-pedas dengan aroma laut yang kuat serta teknik pengasapan tradisional.',
        icon: 'water',
    },
    {
        id: 'keraton',
        title: 'Dapur Keraton & Mataram',
        subtitle: 'Kesabaran Memasak Lambat & Kelembutan Gula Kelapa',
        badge: 'Pedalaman Mataram',
        filterProvince: 'DI Yogyakarta',
        provinces: 'Solo (Surakarta) • DI Yogyakarta • Banyumas • Magelang • Boyolali',
        flavorProfile: 'Harmoni manis gurih legitim, gula kelapa murni, ketumbar sangrai wangi, kaldu rempah pala dan cengkeh.',
        signatureDishes: [
            'Gudeg Manggar & Krecek Basah',
            'Tengkleng Klewer Khas Solo',
            'Serabi Notosuman Gulung Pandan',
            'Nasi Liwet Gurih Suwir Ayam',
            'Soto Sokaraja Sambal Kacang',
            'Bakmi Jawa Godhog Arang',
        ],
        description:
            'Dipengaruhi tradisi adiluhung keraton Mataram. Menekankan ketelatenan memasak dengan api kecil berjam-jam (slow cooking), melunakkan daging dan meresapkan bumbu kelapa hingga ke serat terdalam.',
        icon: 'castle',
    },
    {
        id: 'parahyangan',
        title: 'Dapur Parahyangan & Pasundan',
        subtitle: 'Kemurnian Alam Pegunungan, Lalap Segar & Sambal Terasi',
        badge: 'Bumi Pasundan & Banten',
        filterProvince: 'Jawa Barat',
        provinces: 'Bandung • Bogor • Cianjur • Garut • Tasikmalaya • Serang • Pandeglang',
        flavorProfile: 'Segar renyah sayur mentah, aroma daun pisang bakar, gurih kelapa sangrai, pedas asam jeruk limau.',
        signatureDishes: [
            'Nasi Timbel Komplit Merang',
            'Laksa Bogor Kuah Oncom',
            'Pepes Ikan Mas Duri Lunak',
            'Karedok Leunca Daun Kemangi',
            'Nasi Tutug Oncom Tasikmalaya',
            'Colenak Saus Kinca Kelapa',
        ],
        description:
            'Refleksi kedekatan masyarakat Sunda dengan alam pegunungan yang hijau dan subur. Menghargai kesegaran bahan alami tanpa bumbu berlebihan, memadukan lalapan mentah dan kepedasan sambal dadak.',
        icon: 'forest',
    },
    {
        id: 'betawi',
        title: 'Dapur Betawi & Peranakan',
        subtitle: 'Peleburan Silang Budaya Rempah Dunia di Muara Sungai',
        badge: 'Muara Batavia & Pesisir',
        filterProvince: 'DKI Jakarta',
        provinces: 'DKI Jakarta • Tangerang • Bekasi • Depok • Lasem',
        flavorProfile: 'Kuah santan gurih berempah Timur Tengah, kecap manis kedelai hitam Tionghoa, dan asam segar cuka aren.',
        signatureDishes: [
            'Soto Betawi Kuah Susu Sapi Rempah',
            'Soto Tangkar Iga & Babat Kuning',
            'Asinan Betawi Kamboja Kuah Kacang',
            'Laksa Tangerang Ny. Sukun',
            'Nasi Ulam Daun Pegagan Pasar Lama',
            'Gabus Pucung Kuah Kluwek Hitam',
        ],
        description:
            'Koleksi rasa legendaris hasil akulturasi ratusan tahun antara masyarakat lokal dengan saudagar Gujarat, Arab, Portugis, dan Tionghoa. Kaya akan rempah kapulaga, kayu manis, dan kuah santan gurih.',
        icon: 'hub',
    },
];

const JAVAFOOD_HQ = {
    name: 'Studio Kurasi & Pusat Operasional JAVAFood',
    street: 'Jl. Pandanaran No. 78, Kawasan Simpang Lima, Kec. Semarang Tengah',
    city: 'Kota Semarang, Jawa Tengah 50241',
    hours: 'Senin – Minggu, 08.00 – 21.00 WIB',
    coordsLabel: '-6.9903° LS, 110.4229° BT',
    mapUrl: 'https://maps.google.com/?q=-6.9903,110.4229',
    coverage: 'Koridor Pantura, Keraton Solo–Yogyakarta, Parahyangan, Batavia, hingga Tapal Kuda Jawa Timur',
};

interface ContactCardItem {
    id: string;
    title: string;
    desc: string;
    bgVar: string;
    inkVar: string;
    routeLabel: string;
    routeHref: string;
    externalLabel: string;
    externalHref: string;
    copyValue: string;
    icon: React.ReactNode;
}

export default function About() {
    const { auth, stats } = usePage<{
        auth?: any;
        stats?: { totalSpots?: number; totalRegions?: number; totalCategories?: number };
    }>().props;
    const totalSpots = stats?.totalSpots ?? 342;
    const totalRegions = stats?.totalRegions ?? 58;
    const totalCategories = stats?.totalCategories ?? 12;

    const impactStats = [
        { value: totalSpots.toLocaleString('id-ID'), label: 'Spot Kuliner Otentik', sub: 'Terkurasi dari warung tenda hingga depot bersejarah.' },
        { value: totalRegions.toLocaleString('id-ID'), label: 'Kabupaten & Kota', sub: 'Menjangkau 6 provinsi dari Banten hingga Banyuwangi.' },
        { value: totalCategories.toLocaleString('id-ID'), label: 'Klaster Warisan Rasa', sub: 'Makanan berkuah, sate bakar, keraton, mie, & jajanan.' },
        { value: '100%', label: 'Harga Riil Warung', sub: 'Tanpa biaya mark-up terselubung atau rating berbayar.' },
    ];

    const valuesPillars = [
        {
            title: 'Harga Warung Asli (0% Mark-up)',
            desc: 'Seluruh daftar menu dan kisaran harga yang tertera di JAVAFood adalah harga riil sesuai papan menu warung di lokasi, tanpa biaya tambahan terselubung.',
            icon: 'payments',
        },
        {
            title: 'Kurasi Lapangan Nyata, Bukan Rating Palsu',
            desc: 'Tempat makan masuk ke direktori JAVAFood karena konsistensi racikan bumbu, sejarah panjang, dan pengakuan warga lokal—bukan hasil endorse instan.',
            icon: 'verified',
        },
        {
            title: `Peta GPS Presisi Lintas ${totalRegions} Wilayah`,
            desc: 'Dilengkapi koordinat GPS akurat agar penikmat kuliner mudah menemukan warung gang sempit hingga depot bersejarah dari Banten hingga Banyuwangi.',
            icon: 'share_location',
        },
        {
            title: 'Dukungan Langsung UMKM & Warung Sepuh',
            desc: 'Banyak warung legendaris belum memiliki tim digital. JAVAFood menjembatani mereka agar ditemukan generasi muda tanpa memotong komisi penjualan harian.',
            icon: 'diversity_3',
        },
    ];

    const [activeRealmId, setActiveRealmId] = useState<string>('pesisir');
    const [copiedId, setCopiedId] = useState<string | null>(null);
    const revealRef = useScrollReveal([activeRealmId]);

    const activeRealm = HERITAGE_REALMS.find((r) => r.id === activeRealmId) || HERITAGE_REALMS[0];

    const handleCopy = (id: string, text: string) => {
        if (navigator.clipboard) {
            navigator.clipboard.writeText(text);
            setCopiedId(id);
            setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 2000);
        }
    };

    const contactCards: ContactCardItem[] = [
        {
            id: 'explorer',
            title: 'Penikmat & Wisatawan Kuliner',
            desc: 'Cari rekomendasi masakan Jawa otentik di kota tujuan Anda atau usulkan warung tersembunyi agar masuk ke peta kurasi kami.',
            bgVar: 'var(--color-pastel-peach)',
            inkVar: 'var(--color-pastel-peach-ink)',
            routeLabel: 'Buka Peta Kuliner Jawa',
            routeHref: '/jelajah',
            externalLabel: 'Saluran WhatsApp JAVAFood',
            externalHref: 'https://whatsapp.com/channel/0029VbDtLar0QeamTbcJme1F',
            copyValue: 'https://whatsapp.com/channel/0029VbDtLar0QeamTbcJme1F',
            icon: <WhatsAppIcon size={20} />,
        },
        {
            id: 'merchant',
            title: 'Pemilik Warung & Mitra UMKM',
            desc: 'Daftarkan warung tradisional Anda, kelola foto menu & harga asli secara mandiri, serta balas langsung ulasan pelanggan di Studio Merchant.',
            bgVar: 'var(--color-pastel-sage)',
            inkVar: 'var(--color-pastel-sage-ink)',
            routeLabel: auth?.user?.role === 'merchant' ? 'Buka Studio Merchant' : 'Daftar sebagai Mitra Warung',
            routeHref: auth?.user?.role === 'merchant' ? '/merchant/dashboard' : '/register',
            externalLabel: 'Telegram +62 815 7588 5658',
            externalHref: 'https://t.me/+6281575885658',
            copyValue: '+6281575885658',
            icon: <TelegramIcon size={20} />,
        },
        {
            id: 'community',
            title: 'Komunitas, Media & Liputan',
            desc: 'Untuk kolaborasi komunitas kuliner daerah, liputan technopreunership, dokumentasi cerita warisan, maupun kerja sama publikasi.',
            bgVar: 'var(--color-pastel-mist)',
            inkVar: 'var(--color-pastel-mist-ink)',
            routeLabel: 'Buka Layanan CS di Profil',
            routeHref: '/profile#cs',
            externalLabel: '@java_food_technopreunership',
            externalHref: 'https://www.instagram.com/java_food_technopreunership?utm_source=qr&exln=MXJsdWs4dnIxMjI4YQ==',
            copyValue: 'https://www.instagram.com/java_food_technopreunership',
            icon: <InstagramIcon size={20} />,
        },
    ];

    return (
        <>
            <Head>
                <title>Tentang &amp; Kontak JAVAFood</title>
                <meta
                    name="description"
                    content={`Kisah pelestarian ${totalSpots} kuliner otentik Pulau Jawa di ${totalRegions} kabupaten/kota serta direktori kontak langsung tim kurator JAVAFood.`}
                />
            </Head>

            <div ref={revealRef} className="w-full bg-surface text-ink-900 overflow-x-clip">
                {/* 1. EDITORIAL HERO (Viewport-Adaptive across 4:3 & 16:9) */}
                <section className="relative px-5 py-[clamp(2.5rem,7svh,5rem)] lg:px-12 border-b border-ink-200/80 bg-linear-to-b from-background-light/70 via-surface to-surface">
                    <div className="max-w-4xl mx-auto text-center">
                        <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-primary/10 border border-primary/20 text-primary text-xs font-extrabold uppercase tracking-wider mb-5">
                            <span className="material-symbols-outlined text-[16px]">auto_stories</span>
                            <span>Manifesto Warisan Rasa Jawa</span>
                        </span>

                        <h1 className="font-editorial text-[clamp(2.25rem,4.5vw,4.25rem)] text-ink-900 leading-[1.06] mb-5">
                            Merawat denyut rasa <em className="serif-accent text-primary">otentik</em> dari Tanah Jawa.
                        </h1>

                        <p className="font-sans text-sm sm:text-base md:text-lg text-ink-600 leading-relaxed max-w-2xl mx-auto mb-9 font-medium">
                            Dari gang sempit belakang keraton, kepulan asap pesisir Pantura, keasrian Parahyangan, hingga kuah rempah Madura—kami memetakan <strong className="text-ink-900">{totalSpots} warung legendaris</strong> dengan cerita nyata di balik tiap hidangannya.
                        </p>

                        <div className="flex flex-wrap items-center justify-center gap-3.5">
                            <Link
                                href="/jelajah"
                                prefetch
                                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full bg-ink-900 hover:bg-primary text-white font-bold text-sm transition-all duration-300 shadow-md hover:-translate-y-0.5"
                            >
                                <span className="material-symbols-outlined text-[18px]">map</span>
                                <span>Jelajahi Peta Kuliner</span>
                            </Link>
                            <a
                                href="#hubungi-kami"
                                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full bg-surface hover:bg-background-light text-ink-900 border border-ink-300 font-bold text-sm transition-all duration-300"
                            >
                                <span>Hubungi Tim Kami</span>
                                <span className="material-symbols-outlined text-[17px]">arrow_downward</span>
                            </a>
                        </div>
                    </div>
                </section>

                {/* 2. METRIK KURASI */}
                <section className="px-5 py-14 lg:px-12 max-w-6xl mx-auto">
                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4" data-reveal="waiting">
                        {impactStats.map((stat, idx) => (
                            <div
                                key={idx}
                                className="p-5 sm:p-6 rounded-3xl bg-background-light/65 border border-ink-200/90 flex flex-col justify-between"
                            >
                                <span className="flap-tile text-2xl sm:text-3xl font-extrabold self-start mb-4">
                                    {stat.value}
                                </span>
                                <div>
                                    <h2 className="font-display text-sm sm:text-base font-extrabold text-ink-900 mb-1">
                                        {stat.label}
                                    </h2>
                                    <p className="text-xs text-ink-600 leading-relaxed">{stat.sub}</p>
                                </div>
                            </div>
                        ))}
                    </div>
                </section>

                {/* 3. EMPAT RANAH DAPUR JAWA */}
                <section id="dapur-jawa" className="px-5 py-16 lg:px-12 bg-background-light/50 border-y border-ink-200/80">
                    <div className="max-w-6xl mx-auto" data-reveal="waiting">
                        <div className="max-w-2xl mb-10">
                            <span className="text-xs font-extrabold uppercase tracking-widest text-primary block mb-2">
                                Geografi Cita Rasa
                            </span>
                            <h2 className="font-editorial text-3xl sm:text-4xl md:text-5xl text-ink-900 leading-tight">
                                Empat ranah dapur <em className="serif-accent text-primary">Nusantara</em> di Pulau Jawa
                            </h2>
                        </div>

                        <div className="grid grid-cols-2 md:grid-cols-4 gap-2.5 mb-6">
                            {HERITAGE_REALMS.map((realm) => {
                                const isSelected = realm.id === activeRealmId;
                                return (
                                    <button
                                        key={realm.id}
                                        type="button"
                                        onClick={() => setActiveRealmId(realm.id)}
                                        className={`flex items-center gap-2.5 p-3.5 rounded-2xl border text-left transition-all cursor-pointer ${
                                            isSelected
                                                ? 'bg-ink-900 text-white border-ink-900 shadow-sm'
                                                : 'bg-surface hover:bg-white text-ink-800 border-ink-300'
                                        }`}
                                    >
                                        <span className={`material-symbols-outlined text-[20px] ${isSelected ? 'text-amber-300' : 'text-primary'}`}>
                                            {realm.icon}
                                        </span>
                                        <span className="font-display text-xs sm:text-sm font-bold leading-tight">
                                            {realm.title}
                                        </span>
                                    </button>
                                );
                            })}
                        </div>

                        <div className="bg-surface rounded-3xl border border-ink-300/80 p-6 sm:p-8 lg:p-10 shadow-xs">
                            <div className="flex flex-wrap items-start justify-between gap-4 mb-6 pb-5 border-b border-ink-200">
                                <div>
                                    <span className="text-[11px] font-extrabold uppercase tracking-wider text-primary">
                                        {activeRealm.badge}
                                    </span>
                                    <h3 className="font-display text-2xl sm:text-3xl font-extrabold text-ink-900 mt-1">
                                        {activeRealm.title}
                                    </h3>
                                    <p className="text-sm text-ink-600 font-medium mt-0.5">{activeRealm.subtitle}</p>
                                </div>
                                <Link
                                    href={`/jelajah?province=${encodeURIComponent(activeRealm.filterProvince)}`}
                                    prefetch
                                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-primary text-white text-xs font-bold hover:bg-primary/90 transition-colors"
                                >
                                    <span>Lihat Wilayah di Peta</span>
                                    <span className="material-symbols-outlined text-[15px]">arrow_forward</span>
                                </Link>
                            </div>

                            <div className="grid md:grid-cols-2 gap-8 items-start">
                                <div className="space-y-4">
                                    <p className="text-sm text-ink-700 leading-relaxed">{activeRealm.description}</p>
                                    <div className="p-4 rounded-2xl bg-background-light border border-ink-200">
                                        <p className="text-[11px] font-extrabold uppercase tracking-wider text-primary mb-1">
                                            Karakter Bumbu &amp; Cita Rasa
                                        </p>
                                        <p className="text-xs sm:text-sm text-ink-800 font-medium leading-relaxed">
                                            {activeRealm.flavorProfile}
                                        </p>
                                    </div>
                                    <p className="text-xs text-ink-500 font-medium">
                                        <strong className="text-ink-800">Kota Utama:</strong> {activeRealm.provinces}
                                    </p>
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                                    {activeRealm.signatureDishes.map((dish, i) => (
                                        <div
                                            key={i}
                                            className="flex items-center gap-2.5 p-3 rounded-2xl bg-background-light/70 border border-ink-200/80"
                                        >
                                            <span className="w-6 h-6 rounded-full bg-primary/12 text-primary text-[11px] font-extrabold flex items-center justify-center shrink-0">
                                                {i + 1}
                                            </span>
                                            <span className="text-xs font-bold text-ink-900 leading-snug">{dish}</span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>
                    </div>
                </section>

                {/* 4. KENAPA HARUS PILIH JAVAFOOD? */}
                <section id="kenapa-javafood" className="px-5 py-16 lg:px-12 max-w-6xl mx-auto scroll-mt-20">
                    <div className="max-w-2xl mb-10" data-reveal="waiting">
                        <span className="text-xs font-extrabold uppercase tracking-widest text-primary block mb-2">
                            Keunggulan Platform
                        </span>
                        <h2 className="font-editorial text-3xl sm:text-4xl md:text-5xl text-ink-900 leading-tight mb-3">
                            Kenapa harus memilih <em className="serif-accent text-primary">JAVAFood</em>?
                        </h2>
                        <p className="text-sm sm:text-base text-ink-600 leading-relaxed">
                            Berbeda dari direktori ulasan acak atau aplikasi pesan antar yang menaikkan harga menu, JAVAFood dirancang khusus menjaga keaslian rasa dan informasi di lapangan.
                        </p>
                    </div>

                    <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5" data-reveal="waiting">
                        {valuesPillars.map((pillar, idx) => (
                            <div
                                key={idx}
                                className="p-6 rounded-3xl bg-surface border border-ink-300/80 shadow-xs flex flex-col gap-3"
                            >
                                <div className="w-11 h-11 rounded-2xl bg-primary/10 text-primary flex items-center justify-center">
                                    <span className="material-symbols-outlined text-[24px]">{pillar.icon}</span>
                                </div>
                                <h3 className="font-display text-base font-extrabold text-ink-900">{pillar.title}</h3>
                                <p className="text-xs sm:text-sm text-ink-600 leading-relaxed">{pillar.desc}</p>
                            </div>
                        ))}
                    </div>
                </section>

                {/* 5. LOKASI PUSAT JAVAFOOD (SEMARANG, JAWA TENGAH) */}
                <section id="lokasi-pusat" className="px-5 py-16 lg:px-12 max-w-6xl mx-auto border-t border-ink-200/80 scroll-mt-20">
                    <div className="grid lg:grid-cols-[1.1fr_1.2fr] gap-8 items-stretch" data-reveal="waiting">
                        <div className="flex flex-col justify-center">
                            <span className="text-xs font-extrabold uppercase tracking-widest text-primary block mb-2">
                                Markas Pusat &amp; Asal Kurasi
                            </span>
                            <h2 className="font-editorial text-3xl sm:text-4xl md:text-5xl text-ink-900 leading-tight mb-4">
                                Berpusat di <em className="serif-accent text-primary">Semarang</em>, menjangkau seluruh Jawa.
                            </h2>
                            <p className="text-sm sm:text-base text-ink-600 leading-relaxed mb-4">
                                JAVAFood lahir dan berkantor pusat di <strong className="text-ink-900">Kota Semarang, Jawa Tengah</strong>—simpul strategis jalur Pantura yang sejak lama mempertemukan ragam rasa dari Batavia, Parahyangan, Keraton Mataram, hingga pesisir Jawa Timur.
                            </p>
                            <p className="text-xs sm:text-sm text-ink-600 leading-relaxed">
                                Dari studio pusat di kawasan Simpang Lima Semarang, tim kurator lapangan kami memverifikasi peta GPS, cerita warisan warung, serta koordinasi langsung dengan ratusan mitra UMKM kuliner di 6 provinsi Pulau Jawa.
                            </p>
                        </div>

                        <div className="rounded-3xl bg-background-light/70 border border-ink-300/80 p-6 sm:p-7 flex flex-col justify-between gap-5 shadow-xs">
                            <div className="flex items-start gap-4">
                                <div className="w-12 h-12 rounded-2xl bg-primary text-white flex items-center justify-center shrink-0 shadow-sm">
                                    <span className="material-symbols-outlined text-[24px]">location_city</span>
                                </div>
                                <div>
                                    <span className="text-[11px] font-extrabold uppercase tracking-wider text-primary">
                                        Pusat Operasional Resmi
                                    </span>
                                    <h3 className="font-display text-lg sm:text-xl font-extrabold text-ink-900 mt-0.5">
                                        {JAVAFOOD_HQ.name}
                                    </h3>
                                </div>
                            </div>

                            <div className="grid sm:grid-cols-2 gap-3.5 text-xs">
                                <div className="p-3.5 rounded-2xl bg-surface border border-ink-200/80 sm:col-span-2">
                                    <p className="font-extrabold text-ink-500 uppercase tracking-wider text-[10px] mb-1">
                                        Alamat Studio Pusat
                                    </p>
                                    <p className="font-bold text-ink-900 text-xs sm:text-sm leading-snug">
                                        {JAVAFOOD_HQ.street}, {JAVAFOOD_HQ.city}
                                    </p>
                                </div>

                                <div className="p-3.5 rounded-2xl bg-surface border border-ink-200/80">
                                    <p className="font-extrabold text-ink-500 uppercase tracking-wider text-[10px] mb-1">
                                        Titik Koordinat
                                    </p>
                                    <p className="font-bold text-ink-900 tabular-nums">{JAVAFOOD_HQ.coordsLabel}</p>
                                </div>

                                <div className="p-3.5 rounded-2xl bg-surface border border-ink-200/80">
                                    <p className="font-extrabold text-ink-500 uppercase tracking-wider text-[10px] mb-1">
                                        Jam Operasional Kurasi &amp; CS
                                    </p>
                                    <p className="font-bold text-ink-900">{JAVAFOOD_HQ.hours}</p>
                                </div>

                                <div className="p-3.5 rounded-2xl bg-surface border border-ink-200/80 sm:col-span-2">
                                    <p className="font-extrabold text-ink-500 uppercase tracking-wider text-[10px] mb-1">
                                        Wilayah Jangkauan Aktif
                                    </p>
                                    <p className="font-medium text-ink-700 leading-relaxed">{JAVAFOOD_HQ.coverage}</p>
                                </div>
                            </div>

                            <div className="flex flex-wrap items-center gap-2.5 pt-1">
                                <Link
                                    href="/jelajah?search=Semarang"
                                    prefetch
                                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-ink-900 hover:bg-primary text-white text-xs font-extrabold transition-colors"
                                >
                                    <span className="material-symbols-outlined text-[15px]">map</span>
                                    <span>Lihat Pusat Semarang di Peta</span>
                                </Link>
                                <a
                                    href={JAVAFOOD_HQ.mapUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-surface hover:bg-background-light border border-ink-300 text-ink-800 text-xs font-bold transition-colors"
                                >
                                    <span>Google Maps</span>
                                    <span className="material-symbols-outlined text-[14px]">north_east</span>
                                </a>
                                <button
                                    type="button"
                                    onClick={() => handleCopy('hq-address', `${JAVAFOOD_HQ.street}, ${JAVAFOOD_HQ.city}`)}
                                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-surface hover:bg-ink-100 border border-ink-300 text-ink-800 text-xs font-bold transition-colors cursor-pointer"
                                >
                                    <span className="material-symbols-outlined text-[14px]">
                                        {copiedId === 'hq-address' ? 'check' : 'content_copy'}
                                    </span>
                                    <span>{copiedId === 'hq-address' ? 'Alamat Tersalin' : 'Salin Alamat'}</span>
                                </button>
                            </div>
                        </div>
                    </div>
                </section>

                {/* 5. LA LISTE INSPIRED CONTACT & ACTION CARDS ("Who would you like to reach?") */}
                <section id="hubungi-kami" className="px-5 py-16 md:py-20 lg:px-12 bg-background-light/60 border-t border-ink-200 scroll-mt-20">
                    <div className="max-w-6xl mx-auto">
                        <div className="max-w-2xl mb-10" data-reveal="waiting">
                            <span className="text-xs font-extrabold uppercase tracking-widest text-primary block mb-2">
                                Direktori Kontak &amp; Aksi Cepat
                            </span>
                            <h2 className="font-editorial text-3xl sm:text-4xl md:text-5xl text-ink-900 leading-tight mb-3">
                                Siapa yang ingin Anda <em className="serif-accent text-primary">hubungi</em>?
                            </h2>
                            <p className="text-sm sm:text-base text-ink-600 leading-relaxed">
                                Setiap jalur memiliki tujuan langsung: klik tautan halaman tujuan atau hubungi kanal resmi kami, lengkap dengan tombol salin cepat.
                            </p>
                        </div>

                        {/* 3 Primary Pastel Cards */}
                        <div className="grid md:grid-cols-3 gap-5 mb-5" data-reveal="waiting">
                            {contactCards.map((card) => {
                                const isCopied = copiedId === card.id;
                                return (
                                    <div
                                        key={card.id}
                                        className="rounded-3xl p-6 md:p-7 flex flex-col gap-4 h-full transition-transform duration-300 hover:-translate-y-1"
                                        style={{ backgroundColor: card.bgVar }}
                                    >
                                        {/* Top Icon Chip */}
                                        <div className="flex items-center gap-2">
                                            <span
                                                className="h-11 w-11 rounded-2xl bg-white/85 flex items-center justify-center shadow-xs"
                                                style={{ color: card.inkVar }}
                                            >
                                                {card.icon}
                                            </span>
                                        </div>

                                        {/* Title & Description */}
                                        <div className="flex flex-col gap-1.5">
                                            <h3 className="font-display text-xl font-extrabold tracking-tight text-ink-900">
                                                {card.title}
                                            </h3>
                                            <p className="text-xs sm:text-sm text-ink-700 leading-relaxed">
                                                {card.desc}
                                            </p>
                                        </div>

                                        {/* Direct Destination Link (La Liste "Our method ->" pattern) */}
                                        <Link
                                            href={card.routeHref}
                                            prefetch
                                            className="group inline-flex items-center gap-1.5 self-start text-xs sm:text-sm font-extrabold mb-2"
                                            style={{ color: card.inkVar }}
                                        >
                                            <span>{card.routeLabel}</span>
                                            <span className="material-symbols-outlined text-[16px] transition-transform group-hover:translate-x-1">
                                                arrow_forward
                                            </span>
                                        </Link>

                                        {/* Bottom Action Capsule with Direct External Link + Copy Button */}
                                        <div className="flex items-center gap-2 rounded-full p-1.5 pl-4 mt-auto bg-surface shadow-sm border border-ink-200/70">
                                            <a
                                                href={card.externalHref}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="group flex min-w-0 flex-1 items-center gap-1.5 text-xs font-bold text-ink-900 hover:text-primary"
                                            >
                                                <span className="truncate">{card.externalLabel}</span>
                                                <span className="material-symbols-outlined text-[15px] shrink-0 opacity-60 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
                                                    north_east
                                                </span>
                                            </a>
                                            <button
                                                type="button"
                                                onClick={() => handleCopy(card.id, card.copyValue)}
                                                title={isCopied ? 'Tersalin!' : 'Salin kontak / tautan'}
                                                aria-label="Salin kontak"
                                                className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-background-light hover:bg-ink-200/70 text-ink-800 transition-colors cursor-pointer"
                                            >
                                                <span className="material-symbols-outlined text-[16px]">
                                                    {isCopied ? 'check' : 'content_copy'}
                                                </span>
                                            </button>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>

                        {/* Secondary Wide Card ("Belum menemukan yang dicari?") */}
                        <div
                            className="rounded-3xl p-6 md:p-7 flex flex-col md:flex-row md:items-center justify-between gap-5 border border-ink-300/70"
                            style={{ backgroundColor: 'var(--color-pastel-blush)' }}
                            data-reveal="waiting"
                        >
                            <div className="max-w-xl">
                                <div className="flex items-center gap-2.5 mb-1.5">
                                    <span
                                        className="h-9 w-9 rounded-xl bg-white/85 flex items-center justify-center"
                                        style={{ color: 'var(--color-pastel-blush-ink)' }}
                                    >
                                        <ThreadsIcon size={17} />
                                    </span>
                                    <h3 className="font-display text-lg font-extrabold text-ink-900">
                                        Butuh bantuan langsung dari Tim CS JAVAFood?
                                    </h3>
                                </div>
                                <p className="text-xs sm:text-sm text-ink-700 leading-relaxed">
                                    Layanan Live Chat CS kini terpusat di halaman <strong>Profil</strong> agar pengalaman jelajah Anda tetap bersih, atau sapa kami di Threads resmi.
                                </p>
                            </div>

                            <div className="flex flex-wrap items-center gap-2.5">
                                <Link
                                    href="/profile#cs"
                                    className="inline-flex items-center gap-1.5 px-5 py-3 rounded-full bg-ink-900 hover:bg-primary text-white text-xs font-bold transition-colors shadow-sm"
                                >
                                    <span className="material-symbols-outlined text-[16px]">support_agent</span>
                                    <span>Buka Live Chat di Profil</span>
                                </Link>
                                <div className="flex items-center gap-1.5 rounded-full p-1 pl-4 bg-surface border border-ink-200 shadow-xs">
                                    <a
                                        href="https://www.threads.com/@javafood_technopreunership"
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="text-xs font-bold text-ink-900 hover:text-primary inline-flex items-center gap-1"
                                    >
                                        <span>@javafood_technopreunership</span>
                                        <span className="material-symbols-outlined text-[14px] opacity-60">north_east</span>
                                    </a>
                                    <button
                                        type="button"
                                        onClick={() => handleCopy('threads', 'https://www.threads.com/@javafood_technopreunership')}
                                        title="Salin tautan Threads"
                                        className="grid h-8 w-8 place-items-center rounded-full bg-background-light hover:bg-ink-200/70 text-ink-800 cursor-pointer"
                                    >
                                        <span className="material-symbols-outlined text-[15px]">
                                            {copiedId === 'threads' ? 'check' : 'content_copy'}
                                        </span>
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                </section>
            </div>
        </>
    );
}

About.layout = (page: React.ReactNode) => <AppLayout activeTab="about">{page}</AppLayout>;
