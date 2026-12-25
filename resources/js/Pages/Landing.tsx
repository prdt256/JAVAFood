import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Head, Link, router, usePage } from '@inertiajs/react';
import AppLayout from '@/Layouts/AppLayout';
import SpotCard, { CulinarySpot, getCategoryFallbackImage } from '@/Components/SpotCard';
import { useScrollReveal } from '@/hooks/useScrollReveal';

interface Category {
    id: number;
    name: string;
}

interface TagData {
    id: number;
    name: string;
    slug: string;
}

interface FeaturedSpotDB {
    id: number;
    name: string;
    description: string;
    address?: string;
    price: string | number;
    is_promoted: boolean;
    average_rating: number;
    review_count: number;
    category?: Category | null;
    tags?: TagData[];
    media?: { id: number; original_url: string }[];
    gallery_urls?: string[];
    menu_count?: number;
    social_links?: { whatsapp?: string } | null;
}

interface MarqueeSpotItem {
    id: number;
    name: string;
    address?: string;
    price: string | number;
    category_name?: string;
    media?: { id: number; original_url: string }[];
    gallery_urls?: string[];
}

const CURATED_SPOTS = /(Lekker Paimo|Lumpia Gang Lombok|Mie Kopyok Pak Dhuwur|Nasi Gandul Pak Memet|Soto Bangkong|Toko Oen Semarang)/i;

function resolveSpotImageUrl(name: string, media?: { original_url: string }[], galleryUrls?: string[], categoryOrTags?: string): string {
    if (media && media.length > 0 && media[0].original_url) return media[0].original_url;
    if (galleryUrls && galleryUrls.length > 0 && galleryUrls[0]) return galleryUrls[0];
    if (CURATED_SPOTS.test(name)) {
        const folderName = name.toUpperCase().replace(/\s+/g, '_');
        return `/images/merchants/${folderName}/unnamed.webp`;
    }
    return getCategoryFallbackImage(categoryOrTags, name);
}

const MARQUEE_DESTINATIONS = [
    { label: 'Semarang', query: 'Semarang' },
    { label: 'Yogyakarta', query: 'Yogyakarta' },
    { label: 'Surakarta (Solo)', query: 'Solo' },
    { label: 'Bandung', query: 'Bandung' },
    { label: 'Surabaya', query: 'Surabaya' },
    { label: 'Malang', query: 'Malang' },
    { label: 'Cirebon', query: 'Cirebon' },
    { label: 'Pekalongan', query: 'Pekalongan' },
    { label: 'Kudus & Pati', query: 'Kudus' },
    { label: 'Bogor', query: 'Bogor' },
    { label: 'Madura', query: 'Madura' },
    { label: 'Banyuwangi', query: 'Banyuwangi' },
];

const REALM_GATEWAYS = [
    {
        id: 'pesisir',
        badge: 'Pantura & Madura',
        title: 'Dapur Pesisir',
        desc: 'Gurih rempah tajam, ikan asap arang jati, sate muda Tegal, hingga petis pesisir Timur.',
        province: 'Jawa Tengah',
        bgVar: 'var(--color-pastel-peach)',
        inkVar: 'var(--color-pastel-peach-ink)',
        icon: 'water',
    },
    {
        id: 'keraton',
        badge: 'Solo & Yogyakarta',
        title: 'Dapur Keraton',
        desc: 'Harmoni manis legitim gula kelapa, gudeg lambat berjam-jam, serabi, dan kaldu rempah halus.',
        province: 'DI Yogyakarta',
        bgVar: 'var(--color-pastel-sage)',
        inkVar: 'var(--color-pastel-sage-ink)',
        icon: 'castle',
    },
    {
        id: 'parahyangan',
        badge: 'Sunda & Banten',
        title: 'Dapur Parahyangan',
        desc: 'Kesegaran lalap pegunungan, pepes daun pisang bakar, sambal dadak, dan laksa hangat.',
        province: 'Jawa Barat',
        bgVar: 'var(--color-pastel-mist)',
        inkVar: 'var(--color-pastel-mist-ink)',
        icon: 'forest',
    },
    {
        id: 'betawi',
        badge: 'Batavia & Muara',
        title: 'Betawi & Peranakan',
        desc: 'Silang budaya rempah kapulaga, kuah soto santan susu, nasi ulam, dan laksa peranakan.',
        province: 'DKI Jakarta',
        bgVar: 'var(--color-pastel-blush)',
        inkVar: 'var(--color-pastel-blush-ink)',
        icon: 'hub',
    },
];

export default function Landing() {
    const {
        featuredSpots = [],
        marqueeSpots = [],
        stats = { totalSpots: 290, totalCategories: 12 },
        categories = [],
        auth,
    } = usePage<{
        featuredSpots: FeaturedSpotDB[];
        marqueeSpots?: MarqueeSpotItem[];
        stats: { totalSpots: number; totalCategories: number };
        categories: Category[];
        auth: { user?: { id: number; name: string; role: string; subscription_tier?: string }; favorite_spots?: number[] };
    }>().props;

    const [heroSearch, setHeroSearch] = useState('');
    const [isMarqueePaused, setIsMarqueePaused] = useState(false);
    const [isMarqueeVisible, setIsMarqueeVisible] = useState(true);
    const marqueeSectionRef = useRef<HTMLDivElement | null>(null);
    const revealRef = useScrollReveal([featuredSpots.length]);
    const favoriteSet = useMemo(() => new Set(auth?.favorite_spots || []), [auth?.favorite_spots]);

    // Pause CSS marquee animations automatically whenever scrolled out of viewport (saves mobile CPU/battery)
    useEffect(() => {
        const el = marqueeSectionRef.current;
        if (!el || typeof IntersectionObserver === 'undefined') return;
        const obs = new IntersectionObserver(
            ([entry]) => setIsMarqueeVisible(entry.isIntersecting),
            { rootMargin: '120px 0px' }
        );
        obs.observe(el);
        return () => obs.disconnect();
    }, []);

    const compactMarqueeSpots = useMemo(() => marqueeSpots.slice(0, 10), [marqueeSpots]);

    const mappedFeatured: CulinarySpot[] = useMemo(
        () =>
            featuredSpots.slice(0, 8).map((spot) => ({
                id: spot.id,
                name: spot.name,
                description: spot.description,
                imageUrl: resolveSpotImageUrl(spot.name, spot.media, spot.gallery_urls, spot.category?.name),
                galleryUrls: spot.gallery_urls || [],
                imageAlt: spot.name,
                rating: spot.average_rating || 4.8,
                location: spot.address || 'Pulau Jawa',
                tags: [spot.category?.name || 'Kuliner Jawa', ...(spot.tags?.map((t) => t.name) || [])],
                priceLevel: `Rp ${Math.round(Number(spot.price) / 1000)}rb`,
                rawPrice: Number(spot.price),
                menuCount: spot.menu_count ?? 0,
                whatsapp: spot.social_links?.whatsapp,
                isVerified: spot.is_promoted,
            })),
        [featuredSpots]
    );

    const heroCollage = mappedFeatured.slice(0, 3);

    const handleHeroSearch = (e: React.FormEvent) => {
        e.preventDefault();
        const trimmed = heroSearch.trim();
        if (trimmed) {
            router.get('/jelajah', { search: trimmed });
        } else {
            router.get('/jelajah');
        }
    };

    const toggleFavorite = (e: React.MouseEvent, id: number) => {
        e.preventDefault();
        e.stopPropagation();
        if (!auth?.user) {
            router.get('/login');
            return;
        }
        router.post(`/favorites/${id}`, {}, { preserveScroll: true, preserveState: true });
    };

    return (
        <>
            <Head title="Beranda Kurasi Kuliner Pulau Jawa" />

            <div ref={revealRef} className="w-full bg-surface text-ink-900 overflow-x-clip">
                {/* ============================================================
                    1. EDITORIAL HERO SECTION (Viewport-Adaptive for 4:3, 16:9 & Mobile)
                    ============================================================ */}
                <section className="relative min-h-[calc(100svh-4rem)] flex items-center px-5 py-[clamp(1.25rem,3.5svh,2.5rem)] lg:px-12 border-b border-ink-200/80 bg-linear-to-b from-background-light/85 via-surface to-surface">
                    <div className="max-w-7xl w-full mx-auto grid lg:grid-cols-[1.12fr_0.88fr] gap-8 lg:gap-12 items-center">
                        {/* Left Editorial Copy & Discovery Search (paints immediately at frame 0, no reveal delay) */}
                        <div>
                            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-pastel-peach text-pastel-peach-ink text-[11px] font-extrabold uppercase tracking-wider mb-4 shadow-2xs">
                                <span className="material-symbols-outlined text-[15px] text-primary fill-icon">verified</span>
                                <span>Direktori Kurasi Independen Se-Pulau Jawa</span>
                            </div>

                            <h1 className="font-editorial text-[clamp(2rem,3.7vw,3.75rem)] text-ink-900 leading-[1.05] mb-4">
                                Panduan paling terkurasi untuk <em className="serif-accent text-primary">warisan rasa</em> Tanah Jawa.
                            </h1>

                            <p className="text-sm sm:text-base text-ink-600 leading-relaxed max-w-xl mb-5 font-medium">
                                Temukan <strong className="text-ink-900">{stats.totalSpots}+ warung legendaris</strong> lintas 58 kota &amp; kabupaten—lengkap dengan peta lokasi presisi, kisaran harga warung asli, dan cerita di balik tiap racikannya.
                            </p>

                            {/* Quick Discovery Search Pill -> /jelajah */}
                            <form
                                onSubmit={handleHeroSearch}
                                className="flex items-center gap-2 p-1.5 pl-4 rounded-full bg-surface border border-ink-300 shadow-[0_12px_32px_-12px_rgba(38,25,17,0.16)] max-w-xl mb-5 focus-within:border-primary transition-colors"
                            >
                                <span className="material-symbols-outlined text-primary text-[20px] shrink-0">search</span>
                                <input
                                    type="text"
                                    value={heroSearch}
                                    onChange={(e) => setHeroSearch(e.target.value)}
                                    placeholder="Cari soto, gudeg, sate, atau nama kota..."
                                    className="w-full bg-transparent text-xs sm:text-sm text-ink-900 font-medium outline-none"
                                />
                                <button
                                    type="submit"
                                    className="px-5 py-2.5 rounded-full bg-primary hover:bg-primary-600 text-white text-xs sm:text-sm font-bold transition-colors shrink-0 cursor-pointer"
                                >
                                    Cari di Peta
                                </button>
                            </form>

                            {/* Primary Navigation Actions */}
                            <div className="flex flex-wrap items-center gap-2.5">
                                <Link
                                    href="/jelajah"
                                    prefetch
                                    className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-ink-900 hover:bg-primary text-white text-xs sm:text-sm font-extrabold transition-all duration-300 shadow-md hover:-translate-y-0.5"
                                >
                                    <span className="material-symbols-outlined text-[18px]">map</span>
                                    <span>Buka Peta Interaktif ({stats.totalSpots}+ Spot)</span>
                                    <span className="material-symbols-outlined text-[16px]">arrow_forward</span>
                                </Link>

                                <Link
                                    href="/about"
                                    prefetch
                                    className="inline-flex items-center gap-1.5 px-5 py-3 rounded-full bg-background-light hover:bg-ink-200/70 text-ink-900 border border-ink-300 text-xs sm:text-sm font-bold transition-colors"
                                >
                                    <span>Tentang &amp; Kontak</span>
                                </Link>

                                {auth?.user?.role === 'merchant' && (
                                    <Link
                                        href="/merchant/dashboard"
                                        className="inline-flex items-center gap-1.5 px-4 py-3 rounded-full bg-pastel-sage text-pastel-sage-ink text-xs font-extrabold transition-transform hover:-translate-y-0.5"
                                    >
                                        <span className="material-symbols-outlined text-[16px]">storefront</span>
                                        <span>Studio Merchant</span>
                                    </Link>
                                )}

                                {auth?.user?.role === 'admin' && (
                                    <Link
                                        href="/admin/dashboard"
                                        className="inline-flex items-center gap-1.5 px-4 py-3 rounded-full bg-pastel-peach text-pastel-peach-ink text-xs font-extrabold transition-transform hover:-translate-y-0.5"
                                    >
                                        <span className="material-symbols-outlined text-[16px]">shield</span>
                                        <span>Panel Admin</span>
                                    </Link>
                                )}
                            </div>
                        </div>

                        {/* Right Curated Collage Preview (Proportional across 4:3 & 16:9 without overflow) */}
                        <div className="relative">
                            {heroCollage.length > 0 && (
                                <div className="grid grid-cols-2 gap-3 sm:gap-3.5 items-stretch">
                                    {/* Main Tall Featured Card */}
                                    <Link
                                        href={`/spot/${heroCollage[0].id}`}
                                        prefetch
                                        className="col-span-2 sm:col-span-1 sm:row-span-2 h-full group relative rounded-3xl bg-surface p-2 border border-ink-300/80 shadow-lg hover:-translate-y-1 transition-all duration-300 flex flex-col"
                                    >
                                        <div className="relative aspect-4/3 sm:aspect-auto sm:flex-1 min-h-44 w-full overflow-hidden rounded-2xl bg-ink-100">
                                            <img
                                                src={heroCollage[0].imageUrl || '/images/food/nasi.webp'}
                                                alt={heroCollage[0].name}
                                                decoding="async"
                                                fetchPriority="high"
                                                className="w-full h-full object-cover object-center transition-transform duration-700 group-hover:scale-105 loaded"
                                                onError={(e) => {
                                                    e.currentTarget.onerror = null;
                                                    e.currentTarget.src = getCategoryFallbackImage(heroCollage[0].tags.join(' '), heroCollage[0].name);
                                                }}
                                            />
                                            <span className="badge-shine absolute top-2.5 left-2.5 px-2.5 py-1 rounded-full bg-ink-900/90 text-amber-200 text-[10px] font-extrabold">
                                                ★ Sorotan Utama
                                            </span>
                                            <span
                                                className="absolute top-2.5 right-2.5 px-2.5 py-1 rounded-full text-xs font-extrabold tabular-nums"
                                                style={{ backgroundColor: 'var(--color-pastel-peach)', color: 'var(--color-pastel-peach-ink)' }}
                                            >
                                                ★ {heroCollage[0].rating.toFixed(1)}
                                            </span>
                                        </div>
                                        <div className="px-2 pt-2.5 pb-1 shrink-0">
                                            <p className="font-display font-extrabold text-sm sm:text-base text-ink-900 group-hover:text-primary line-clamp-1">
                                                {heroCollage[0].name}
                                            </p>
                                            <p className="text-xs text-ink-500 truncate mt-0.5">{heroCollage[0].location}</p>
                                            <p className="text-xs font-extrabold text-primary mt-1.5 tabular-nums">
                                                Mulai Rp {Number(heroCollage[0].rawPrice || 20000).toLocaleString('id-ID')}
                                            </p>
                                        </div>
                                    </Link>

                                    {/* Secondary Compact Stack */}
                                    {heroCollage.slice(1, 3).map((item) => (
                                        <Link
                                            key={item.id}
                                            href={`/spot/${item.id}`}
                                            prefetch
                                            className="group rounded-3xl bg-surface p-2 border border-ink-300/80 shadow-md hover:-translate-y-1 transition-all duration-300 flex flex-col"
                                        >
                                            <div className="relative aspect-16/10 w-full overflow-hidden rounded-2xl bg-ink-100">
                                                <img
                                                    src={item.imageUrl || '/images/food/soto.webp'}
                                                    alt={item.name}
                                                    loading="lazy"
                                                    decoding="async"
                                                    className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                                                    onLoad={(e) => e.currentTarget.classList.add('loaded')}
                                                    onError={(e) => {
                                                        e.currentTarget.onerror = null;
                                                        e.currentTarget.src = getCategoryFallbackImage(item.tags.join(' '), item.name);
                                                    }}
                                                />
                                                <span
                                                    className="absolute top-2 right-2 px-2 py-0.5 rounded-full text-[11px] font-extrabold tabular-nums"
                                                    style={{ backgroundColor: 'var(--color-pastel-peach)', color: 'var(--color-pastel-peach-ink)' }}
                                                >
                                                    ★ {item.rating.toFixed(1)}
                                                </span>
                                            </div>
                                            <div className="px-1.5 pt-2.5 pb-1">
                                                <p className="font-display font-bold text-xs sm:text-sm text-ink-900 group-hover:text-primary line-clamp-1">
                                                    {item.name}
                                                </p>
                                                <p className="text-[11px] text-ink-500 truncate">{item.location}</p>
                                            </div>
                                        </Link>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>
                </section>

                {/* ============================================================
                    2. FOUR KEY JAVAFOOD PILLARS (Placed right under Hero!)
                    ============================================================ */}
                <section className="px-5 pt-12 pb-10 md:pt-14 md:pb-12 lg:px-12 max-w-7xl mx-auto">
                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                        {[
                            { val: `${stats.totalSpots}+`, title: 'Tempat Terkurasi', sub: 'Warung legendaris, depot kolonial, hingga kuliner gang.' },
                            { val: '58', title: 'Kota & Kabupaten', sub: 'Terpetakan lengkap dengan titik koordinat GPS akurat.' },
                            { val: String(stats.totalCategories || 12), title: 'Klaster Hidangan', sub: 'Soto, sate, gudeg, rawon, mie khas, hingga jajanan pasar.' },
                            { val: '0%', title: 'Mark-up Harga', sub: 'Kisaran harga riil sesuai papan menu warung di lokasi.' },
                        ].map((m, idx) => (
                            <div
                                key={idx}
                                className="p-5 rounded-3xl bg-background-light/55 border border-ink-200/90 flex flex-col justify-between"
                            >
                                <span className="flap-tile text-2xl sm:text-3xl font-extrabold self-start mb-3.5">
                                    {m.val}
                                </span>
                                <div>
                                    <h2 className="font-display font-extrabold text-sm sm:text-base text-ink-900">{m.title}</h2>
                                    <p className="text-xs text-ink-600 mt-1 leading-relaxed">{m.sub}</p>
                                </div>
                            </div>
                        ))}
                    </div>
                </section>

                {/* ============================================================
                    3. CONTAINED SLOW LOCATION MARQUEE + LARGER PHOTO CARDS STRIP
                    (La Liste Reference: Aligned container + edge fade + pause control)
                    ============================================================ */}
                <section className="px-5 py-8 md:py-10 lg:px-12 max-w-7xl mx-auto">
                    <div
                        ref={marqueeSectionRef}
                        className={`rounded-3xl border border-ink-200/90 bg-background-light/55 py-6 px-3 sm:px-5 space-y-5 overflow-hidden ${
                            isMarqueePaused || !isMarqueeVisible ? 'editorial-marquee-paused' : ''
                        }`}
                    >
                        {/* Top Bar: Description + Pause/Play & Map Shortcut (La Liste Reference) */}
                        <div className="flex flex-wrap items-center justify-between gap-3 px-2 sm:px-3">
                            <p className="text-xs sm:text-sm font-medium text-ink-600">
                                Jelajah cepat <strong className="text-ink-900">58 kota</strong> &amp;{' '}
                                <strong className="text-ink-900">cuplikan tempat makan</strong> se-Pulau Jawa
                            </p>
                            <div className="flex items-center gap-3">
                                <button
                                    type="button"
                                    onClick={() => setIsMarqueePaused((prev) => !prev)}
                                    aria-label={isMarqueePaused ? 'Putar animasi showcase' : 'Jeda animasi showcase'}
                                    title={isMarqueePaused ? 'Putar Showcase' : 'Jeda Showcase'}
                                    className="w-8 h-8 rounded-full border border-ink-300 bg-surface hover:border-primary text-ink-700 hover:text-primary flex items-center justify-center transition-colors cursor-pointer"
                                >
                                    <span className="material-symbols-outlined text-[16px]">
                                        {isMarqueePaused ? 'play_arrow' : 'pause'}
                                    </span>
                                </button>
                                <Link
                                    href="/jelajah"
                                    prefetch
                                    className="inline-flex items-center gap-1 text-xs font-extrabold text-ink-800 hover:text-primary transition-colors"
                                >
                                    <span>Eksplor direktori</span>
                                    <span className="material-symbols-outlined text-[15px]">arrow_forward</span>
                                </Link>
                            </div>
                        </div>

                        {/* Row A: Locations Marquee (Contained with Smooth Side Fade) */}
                        <div className="editorial-marquee editorial-marquee-fade overflow-hidden py-0.5">
                            <div className="editorial-marquee-track items-center">
                                {[...MARQUEE_DESTINATIONS, ...MARQUEE_DESTINATIONS].map((dest, idx) => (
                                    <Link
                                        key={`${dest.label}-${idx}`}
                                        href={`/jelajah?search=${encodeURIComponent(dest.query)}`}
                                        className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-surface hover:bg-primary hover:text-white border border-ink-300/80 text-xs font-bold text-ink-800 transition-colors shrink-0 mr-3 shadow-2xs"
                                    >
                                        <span className="w-1.5 h-1.5 rounded-full bg-primary shrink-0" aria-hidden="true" />
                                        <span>{dest.label}</span>
                                    </Link>
                                ))}
                            </div>
                        </div>

                        {/* Row B: Culinary Spot Photo Cards Marquee (Larger Photo Preview + Contained Edge Fade) */}
                        {compactMarqueeSpots.length > 0 && (
                            <div className="editorial-marquee editorial-marquee-fade overflow-hidden pt-1">
                                <div className="editorial-marquee-track-reverse items-stretch">
                                    {[...compactMarqueeSpots, ...compactMarqueeSpots].map((spot, idx) => {
                                        const imgUrl = resolveSpotImageUrl(
                                            spot.name,
                                            spot.media,
                                            spot.gallery_urls,
                                            spot.category_name
                                        );
                                        return (
                                            <Link
                                                key={`mq-spot-${spot.id}-${idx}`}
                                                href={`/spot/${spot.id}`}
                                                className="group w-60 sm:w-68 shrink-0 mr-4 rounded-3xl bg-surface p-2.5 border border-ink-300/80 shadow-xs hover:border-primary/60 hover:-translate-y-0.5 transition-all flex flex-col"
                                            >
                                                <div className="relative h-36 sm:h-40 w-full rounded-2xl overflow-hidden bg-ink-100 shrink-0">
                                                    <img
                                                        src={imgUrl}
                                                        alt={spot.name}
                                                        loading="lazy"
                                                        decoding="async"
                                                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                                                        onError={(e) => {
                                                            e.currentTarget.onerror = null;
                                                            e.currentTarget.src = getCategoryFallbackImage(spot.category_name, spot.name);
                                                        }}
                                                    />
                                                    <span className="absolute top-2.5 right-2.5 px-2.5 py-1 rounded-full bg-surface/95 text-primary text-[11px] font-extrabold tabular-nums shadow-xs border border-ink-200/80">
                                                        Rp {Math.round(Number(spot.price) / 1000)}rb
                                                    </span>
                                                    {spot.category_name && (
                                                        <span className="absolute bottom-2 left-2 px-2.5 py-0.5 rounded-full bg-black/75 text-white text-[10px] font-bold max-w-[85%] truncate">
                                                            {spot.category_name}
                                                        </span>
                                                    )}
                                                </div>
                                                <div className="px-1.5 pt-3 pb-1 min-w-0 flex-1 flex flex-col justify-between">
                                                    <p className="font-display font-extrabold text-sm text-ink-900 group-hover:text-primary line-clamp-1">
                                                        {spot.name}
                                                    </p>
                                                    <p className="text-xs text-ink-500 truncate mt-1 flex items-center gap-1">
                                                        <span className="material-symbols-outlined text-[13px] text-primary shrink-0">
                                                            location_on
                                                        </span>
                                                        <span className="truncate">
                                                            {spot.address || 'Pulau Jawa'}
                                                        </span>
                                                    </p>
                                                </div>
                                            </Link>
                                        );
                                    })}
                                </div>
                            </div>
                        )}
                    </div>
                </section>

                {/* ============================================================
                    4. CURATED SHOWCASE (BOUNDED TO MAX 8 COMPACT CARDS!)
                    ============================================================ */}
                <section className="px-5 py-12 md:py-16 lg:px-12 max-w-7xl mx-auto border-t border-ink-200/70">
                    <div className="flex flex-wrap items-end justify-between gap-4 mb-8" data-reveal="waiting">
                        <div>
                            <span className="text-xs font-extrabold uppercase tracking-widest text-primary block mb-1.5">
                                Kurasi Unggulan
                            </span>
                            <h2 className="font-editorial text-3xl sm:text-4xl md:text-5xl text-ink-900 leading-tight">
                                Cuplikan <em className="serif-accent text-primary">Pilihan Jawa</em> terpopuler
                            </h2>
                        </div>

                        <Link
                            href="/jelajah"
                            prefetch
                            className="group inline-flex items-center gap-1.5 rounded-full bg-background-light hover:bg-ink-900 hover:text-white px-5 py-2.5 text-xs sm:text-sm font-extrabold text-ink-900 border border-ink-300 transition-all"
                        >
                            <span>Lihat Semua {stats.totalSpots}+ di Peta</span>
                            <span className="material-symbols-outlined text-[16px] transition-transform group-hover:translate-x-0.5">
                                arrow_forward
                            </span>
                        </Link>
                    </div>

                    {/* Quick Category Jump Pills */}
                    {categories.length > 0 && (
                        <div className="flex flex-wrap items-center gap-2 pb-6" data-reveal="waiting">
                            {categories.slice(0, 10).map((cat) => (
                                <Link
                                    key={cat.id}
                                    href={`/jelajah?category=${encodeURIComponent(cat.name)}`}
                                    className="flex-none px-3.5 py-1.5 rounded-full bg-surface hover:bg-primary/10 hover:border-primary border border-ink-300 text-xs font-bold text-ink-700 hover:text-primary transition-colors"
                                >
                                    {cat.name}
                                </Link>
                            ))}
                        </div>
                    )}

                    {/* Strictly Capped 8-Card Grid (visible immediately without nested reveal/content-visibility thrash) */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                        {mappedFeatured.map((spot) => (
                            <SpotCard
                                key={spot.id}
                                spot={spot}
                                isFavorite={favoriteSet.has(spot.id)}
                                onToggleFavorite={toggleFavorite}
                            />
                        ))}
                    </div>
                </section>

                {/* ============================================================
                    5. FOUR HERITAGE REALMS -> DIRECT MAP DEEP-LINKS
                    ============================================================ */}
                <section className="px-5 py-14 md:py-20 lg:px-12 bg-background-light/55 border-y border-ink-200/80">
                    <div className="max-w-7xl mx-auto">
                        <div className="flex flex-wrap items-end justify-between gap-4 mb-9" data-reveal="waiting">
                            <div>
                                <span className="text-xs font-extrabold uppercase tracking-widest text-primary block mb-1.5">
                                    Eksplorasi Wilayah Rasa
                                </span>
                                <h2 className="font-editorial text-3xl sm:text-4xl md:text-5xl text-ink-900 leading-tight">
                                    Kelezatan yang <em className="serif-accent text-primary">dipetakan</em> per ranah budaya
                                </h2>
                            </div>
                            <Link
                                href="/about#dapur-jawa"
                                prefetch
                                className="text-xs sm:text-sm font-extrabold text-primary hover:underline inline-flex items-center gap-1"
                            >
                                <span>Pelajari sejarah 4 Dapur Jawa</span>
                                <span className="material-symbols-outlined text-[16px]">arrow_forward</span>
                            </Link>
                        </div>

                        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4" data-reveal="waiting">
                            {REALM_GATEWAYS.map((realm) => (
                                <Link
                                    key={realm.id}
                                    href={`/jelajah?province=${encodeURIComponent(realm.province)}`}
                                    prefetch
                                    className="group rounded-3xl p-6 flex flex-col justify-between gap-5 transition-transform duration-300 hover:-translate-y-1"
                                    style={{ backgroundColor: realm.bgVar }}
                                >
                                    <div>
                                        <div className="flex items-center justify-between mb-4">
                                            <span
                                                className="h-10 w-10 rounded-2xl bg-white/85 flex items-center justify-center shadow-2xs"
                                                style={{ color: realm.inkVar }}
                                            >
                                                <span className="material-symbols-outlined text-[20px]">{realm.icon}</span>
                                            </span>
                                            <span
                                                className="text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-1 rounded-full bg-white/75"
                                                style={{ color: realm.inkVar }}
                                            >
                                                {realm.badge}
                                            </span>
                                        </div>
                                        <h3 className="font-display text-lg font-extrabold text-ink-900 mb-1.5">
                                            {realm.title}
                                        </h3>
                                        <p className="text-xs text-ink-700 leading-relaxed">{realm.desc}</p>
                                    </div>

                                    <span
                                        className="inline-flex items-center gap-1 text-xs font-extrabold"
                                        style={{ color: realm.inkVar }}
                                    >
                                        <span>Buka Peta {realm.province}</span>
                                        <span className="material-symbols-outlined text-[15px] transition-transform group-hover:translate-x-1">
                                            arrow_forward
                                        </span>
                                    </span>
                                </Link>
                            ))}
                        </div>
                    </div>
                </section>

                {/* ============================================================
                    6. CLOSING MAP & MITRA INVITATION BANNER
                    ============================================================ */}
                <section className="px-5 py-16 md:py-20 lg:px-12 max-w-7xl mx-auto">
                    <div
                        className="rounded-[32px] p-8 sm:p-10 md:p-14 bg-ink-900 text-white flex flex-col lg:flex-row lg:items-center justify-between gap-8 shadow-xl"
                        data-reveal="waiting"
                    >
                        <div className="max-w-2xl">
                            <span className="inline-block px-3.5 py-1 rounded-full bg-white/12 text-amber-200 text-[11px] font-extrabold uppercase tracking-wider mb-4">
                                Siap Menjelajah Hari Ini?
                            </span>
                            <h2 className="font-editorial text-3xl sm:text-4xl md:text-5xl text-white leading-tight mb-3">
                                Buka peta interaktif untuk rasa <em className="serif-accent text-amber-300">hari ini</em> maupun perjalanan jauh.
                            </h2>
                            <p className="text-xs sm:text-sm md:text-base text-ink-200 leading-relaxed">
                                Gunakan filter provinsi, kota, kategori masakan, dan batas harga—atau daftarkan warung keluarga Anda sebagai Mitra Merchant resmi JAVAFood.
                            </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-3 shrink-0">
                            <Link
                                href="/jelajah"
                                prefetch
                                className="inline-flex items-center gap-2 px-6 py-4 rounded-full bg-primary hover:bg-primary-400 text-white text-xs sm:text-sm font-extrabold transition-all shadow-lg hover:-translate-y-0.5"
                            >
                                <span className="material-symbols-outlined text-[19px]">explore</span>
                                <span>Mulai Jelajah Peta</span>
                            </Link>
                            <Link
                                href="/about#hubungi-kami"
                                prefetch
                                className="inline-flex items-center gap-2 px-6 py-4 rounded-full bg-white/10 hover:bg-white/20 text-white border border-white/20 text-xs sm:text-sm font-bold transition-colors"
                            >
                                <span>Hubungi Kurator</span>
                            </Link>
                        </div>
                    </div>
                </section>
            </div>
        </>
    );
}

Landing.layout = (page: React.ReactNode) => <AppLayout showSearch={false} activeTab="home">{page}</AppLayout>;

