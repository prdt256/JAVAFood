import 'leaflet/dist/leaflet.css';
import React, { FormEvent, useState, useEffect, useCallback, useRef } from 'react';
import { Head, Link, useForm, usePage, router } from '@inertiajs/react';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import { WhatsAppIcon, TelegramIcon, ThreadsIcon, InstagramIcon } from '@/Components/BrandIcons';
import { getCategoryFallbackImage } from '@/Components/SpotCard';

interface MenuItem {
    name: string;
    price: number;
    original_price?: number;
    badge?: string;
    desc?: string;
    image?: string;
}

interface SocialLinks {
    whatsapp?: string;
    telegram?: string;
    instagram?: string;
    threads?: string;
    x_twitter?: string;
}

interface Review {
    id: number;
    user: {
        id: number;
        name: string;
        role?: string;
        subscription_tier?: string;
        subscription_plan?: string | null;
    };
    rating: number;
    comment: string;
    owner_reply?: string | null;
    owner_replied_at?: string | null;
    is_verified: boolean;
    is_editable: boolean;
    created_at: string;
    media?: {
        id: number;
        original_url: string;
        preview_url?: string;
    }[];
}

interface SpotData {
    id: number;
    name: string;
    description: string;
    address?: string;
    latitude: string;
    longitude: string;
    price: string;
    is_promoted: boolean;
    average_rating: number;
    review_count: number;
    status?: string;
    closed_reason?: string;
    category?: { id: number; name: string };
    tags?: { id: number; name: string; slug: string }[];
    reviews: Review[];
    media?: { id: number; original_url: string }[];
    gallery_urls?: string[];
    menu_items?: MenuItem[];
    social_links?: SocialLinks;
}

export default function CulinarySpotDetail() {
    const { spot, auth } = usePage<{ spot: SpotData; auth: { user?: { id: number; name: string; role: string; subscription_tier?: string }, favorite_spots?: number[] } }>().props;
    const [showReviewForm, setShowReviewForm] = useState(false);
    
    // Edit Review State
    const [editingReviewId, setEditingReviewId] = useState<number | null>(null);
    const [editRating, setEditRating] = useState(5);
    const [editComment, setEditComment] = useState('');
    
    // Lightbox State
    const [lightboxImages, setLightboxImages] = useState<string[]>([]);
    const [currentLightboxIndex, setCurrentLightboxIndex] = useState(0);

    // Closure Report State
    const [isReportingClose, setIsReportingClose] = useState(false);
    const [reportReason, setReportReason] = useState('');

    // Official Owner Reply State (Merchant / Admin)
    const [replyingReviewId, setReplyingReviewId] = useState<number | null>(null);
    const [ownerReplyText, setOwnerReplyText] = useState('');

    const submitOwnerReply = (reviewId: number) => {
        if (!ownerReplyText.trim()) return;
        router.post(
            `/reviews/${reviewId}/reply`,
            { owner_reply: ownerReplyText },
            {
                preserveScroll: true,
                onSuccess: () => {
                    setReplyingReviewId(null);
                    setOwnerReplyText('');
                },
            }
        );
    };

    const isFavorite = auth.favorite_spots?.includes(spot.id) || false;

    const reviewForm = useForm({
        spot_id: spot.id,
        rating: 5,
        comment: '',
        photos: [] as File[],
    });

    const editForm = useForm({
        rating: 5,
        comment: '',
    });

    const [previewImages, setPreviewImages] = useState<string[]>([]);
    const [mobilePhotoIndex, setMobilePhotoIndex] = useState(0);
    const reviewSectionRef = useRef<HTMLDivElement>(null);

    const scrollToReviews = () => {
        setShowReviewForm(true);
        reviewSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    };

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files) {
            const filesArray = Array.from(e.target.files);
            reviewForm.setData('photos', [...reviewForm.data.photos, ...filesArray]);
            
            // Create preview URLs
            const newPreviews = filesArray.map(file => URL.createObjectURL(file));
            setPreviewImages(prev => [...prev, ...newPreviews]);
        }
    };

    const removePhoto = (index: number) => {
        const newPhotos = [...reviewForm.data.photos];
        newPhotos.splice(index, 1);
        reviewForm.setData('photos', newPhotos);

        const newPreviews = [...previewImages];
        URL.revokeObjectURL(newPreviews[index]); // Free memory
        newPreviews.splice(index, 1);
        setPreviewImages(newPreviews);
    };

    const submitReview = (e: FormEvent) => {
        e.preventDefault();
        reviewForm.post('/reviews', {
            preserveScroll: true,
            onSuccess: () => {
                setShowReviewForm(false);
                reviewForm.reset('comment', 'rating', 'photos');
                previewImages.forEach(url => URL.revokeObjectURL(url));
                setPreviewImages([]);
            },
        });
    };

    const toggleFavorite = () => {
        if (!auth.user) {
            window.location.href = '/login';
            return;
        }
        reviewForm.post(`/favorites/${spot.id}`, { preserveScroll: true, preserveState: true });
    };

    const handleReportCloseSubmit = (e: FormEvent) => {
        e.preventDefault();
        router.post(`/spot/${spot.id}/report-close`, { reason: reportReason }, {
            preserveScroll: true,
            onSuccess: () => {
                setIsReportingClose(false);
                setReportReason('');
            }
        });
    };

    const startEditReview = (review: Review) => {
        setEditingReviewId(review.id);
        setEditRating(review.rating);
        setEditComment(review.comment);
        editForm.setData({ rating: review.rating, comment: review.comment });
    };

    const submitEditReview = (e: FormEvent) => {
        e.preventDefault();
        if (editingReviewId === null) return;
        editForm.put(`/reviews/${editingReviewId}`, {
            preserveScroll: true,
            onSuccess: () => setEditingReviewId(null),
        });
    };

    const openLightbox = useCallback((images: string[], index: number) => {
        setLightboxImages(images);
        setCurrentLightboxIndex(index);
        document.body.style.overflow = 'hidden';
    }, []);

    const closeLightbox = useCallback(() => {
        setLightboxImages([]);
        setCurrentLightboxIndex(0);
        document.body.style.removeProperty('overflow');
    }, []);

    const nextImage = useCallback((e?: React.MouseEvent) => {
        if (e) e.stopPropagation();
        setCurrentLightboxIndex((prev) => (prev + 1) % lightboxImages.length);
    }, [lightboxImages.length]);

    const prevImage = useCallback((e?: React.MouseEvent) => {
        if (e) e.stopPropagation();
        setCurrentLightboxIndex((prev) => (prev - 1 + lightboxImages.length) % lightboxImages.length);
    }, [lightboxImages.length]);

    const handleGoBack = useCallback(() => {
        if (typeof window !== 'undefined' && window.history.length > 1) {
            window.history.back();
        } else {
            router.visit('/');
        }
    }, []);

    // Keyboard support: Escape key to go back, plus Lightbox navigation
    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            // Lightbox keys take priority
            if (lightboxImages.length > 0) {
                if (e.key === 'Escape') closeLightbox();
                if (e.key === 'ArrowRight') nextImage();
                if (e.key === 'ArrowLeft') prevImage();
                return;
            }

            // Don't trigger back when typing in form fields
            const target = e.target as HTMLElement;
            if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) {
                return;
            }

            if (isReportingClose) {
                if (e.key === 'Escape') {
                    e.preventDefault();
                    setIsReportingClose(false);
                }
                return;
            }

            // Escape key automatically navigates back
            if (e.key === 'Escape') {
                e.preventDefault();
                handleGoBack();
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [lightboxImages, isReportingClose, closeLightbox, nextImage, prevImage, handleGoBack]);

    // Safety net: always restore scroll when component unmounts
    useEffect(() => {
        return () => {
            document.body.style.removeProperty('overflow');
        };
    }, []);

    const lat = Number(spot.latitude);
    const lng = Number(spot.longitude);

    // A handful of spots have curated local photos from the initial redesign
    // (public/images/merchants/*); real uploaded media always takes priority.
    // Spots with neither show an honest "no photo" placeholder instead of a
    // fake stock image.
    const isKnownSpot = spot.name.match(/(Lekker Paimo|Lumpia Gang Lombok|Mie Kopyok Pak Dhuwur|Nasi Gandul Pak Memet|Soto Bangkong|Toko Oen Semarang)/i);
    const folderName = spot.name.toUpperCase().replace(/\s+/g, '_');

    const defaultFallback = getCategoryFallbackImage(spot.category?.name, spot.name);

    const rawHero: string[] = spot.media && spot.media.length > 0
        ? spot.media.map(m => m.original_url)
        : spot.gallery_urls && spot.gallery_urls.length > 0
            ? spot.gallery_urls
            : isKnownSpot
                ? [
                    `/images/merchants/${folderName}/unnamed.webp`,
                    `/images/merchants/${folderName}/unnamed (1).webp`,
                    `/images/merchants/${folderName}/unnamed (2).webp`,
                ]
                : [defaultFallback];

    const heroImages: string[] = rawHero.length > 0 ? rawHero : [defaultFallback];

    const [desktopSlideIndex, setDesktopSlideIndex] = useState(0);
    const [galleryMode, setGalleryMode] = useState<'slider' | 'grid'>('slider');
    const menuSliderRef = useRef<HTMLDivElement>(null);

    const basePrice = Number(spot.price) || 20000;
    const menuList: MenuItem[] = spot.menu_items && spot.menu_items.length > 0
        ? spot.menu_items
        : [
            {
                name: `Paket Spesial ${spot.name}`,
                price: basePrice,
                original_price: Math.round(basePrice * 1.15),
                badge: 'Best Seller',
                desc: 'Sajian utama racikan khas Jawa dengan bumbu autentik warisan turun-temurun.',
                image: heroImages[0] || '',
            },
            {
                name: 'Paket Komplit + Lauk Pendamping Jawa',
                price: basePrice + 8000,
                original_price: Math.round((basePrice + 8000) * 1.15),
                badge: 'Porsi Puas',
                desc: 'Dilengkapi sate bacem, tempe mendoan/garit hangat, dan minuman tradisional.',
                image: heroImages[1] || heroImages[0] || '',
            },
            {
                name: 'Paket Besek Oleh-Oleh / Buah Tangan',
                price: basePrice * 4,
                original_price: Math.round(basePrice * 4.5),
                badge: 'Buah Tangan',
                desc: 'Dikemas rapi dalam besek bambu tradisional siap dibawa pulang untuk keluarga.',
                image: heroImages[2] || heroImages[0] || '',
            },
        ];

    const waNumber = spot.social_links?.whatsapp || '6281575885658';
    const teleHandle = spot.social_links?.telegram || '+6281575885658';
    const igHandle = spot.social_links?.instagram || 'java_food_technopreunership';
    const threadsHandle = spot.social_links?.threads || 'javafood_technopreunership';

    const scrollMenuSlider = (dir: 'left' | 'right') => {
        if (!menuSliderRef.current) return;
        const amount = dir === 'left' ? -320 : 320;
        menuSliderRef.current.scrollBy({ left: amount, behavior: 'smooth' });
    };

    const openCsCoordination = () => {
        router.visit('/profile#cs');
    };

    const timeAgo = (dateStr: string) => {
        const diff = Date.now() - new Date(dateStr).getTime();
        const days = Math.floor(diff / (1000 * 60 * 60 * 24));
        if (days === 0) return 'Hari ini';
        if (days === 1) return 'Kemarin';
        if (days < 7) return `${days} hari lalu`;
        if (days < 30) return `${Math.floor(days / 7)} minggu lalu`;
        return `${Math.floor(days / 30)} bulan lalu`;
    };

    return (
        <>
            <Head title={spot.name} />
            <div className="relative flex h-auto min-h-screen w-full flex-col bg-background-light text-ink-900">
                {/* Mobile Sticky Top Navigation — nempel di atas saat scroll */}
                <div className="md:hidden sticky top-0 z-40 bg-surface/90 backdrop-blur-md border-b border-ink-200/80 px-4 py-2.5 flex items-center justify-between shadow-xs">
                    <button
                        type="button"
                        onClick={handleGoBack}
                        className="h-10 px-3 rounded-xl bg-surface border border-ink-300 hover:border-primary text-ink-800 flex items-center gap-1.5 text-xs font-bold shadow-xs active:scale-95 transition-all cursor-pointer"
                        aria-label="Kembali"
                    >
                        <span className="material-symbols-outlined text-lg text-primary">arrow_back</span>
                        <span>Kembali</span>
                    </button>
                    <span className="font-display font-bold text-xs text-ink-800 truncate max-w-[160px]">
                        {spot.name}
                    </span>
                    <div className="flex items-center gap-1.5">
                        <button
                            type="button"
                            onClick={() => navigator.share ? navigator.share({ title: spot.name, url: window.location.href }) : navigator.clipboard.writeText(window.location.href)}
                            className="h-9 w-9 rounded-xl bg-surface border border-ink-300 flex items-center justify-center text-ink-800 shadow-xs active:scale-95 transition-all cursor-pointer"
                            aria-label="Bagikan"
                        >
                            <span className="material-symbols-outlined text-[18px]">ios_share</span>
                        </button>
                        <button
                            type="button"
                            onClick={toggleFavorite}
                            className="h-9 w-9 rounded-xl bg-surface border border-ink-300 flex items-center justify-center shadow-xs active:scale-95 transition-all cursor-pointer"
                            aria-label="Favorit"
                        >
                            <span className={`material-symbols-outlined text-[18px] ${isFavorite ? 'text-primary fill-icon' : 'text-ink-800'}`}>favorite</span>
                        </button>
                    </div>
                </div>

                {/* Mobile-native hero — swipeable gallery, overlapping meta sheet */}
                <div className="md:hidden relative">
                    <div
                        className="relative h-[280px] overflow-x-auto no-scrollbar flex snap-x snap-mandatory"
                        onScroll={(e) => {
                            const el = e.currentTarget;
                            setMobilePhotoIndex(Math.round(el.scrollLeft / el.clientWidth));
                        }}
                    >
                        {(heroImages.length > 0 ? heroImages : [null]).map((src, idx) => (
                            <div key={idx} className="relative h-full w-full flex-none snap-start bg-ink-300 bg-cover bg-center flex items-center justify-center" style={src ? { backgroundImage: `url("${src}")` } : undefined}>
                                {!src && <span className="material-symbols-outlined text-ink-400 text-6xl">restaurant</span>}
                            </div>
                        ))}
                        <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,rgba(30,20,12,.32)_0%,transparent_26%,transparent_62%,rgba(30,20,12,.28)_100%)]" />
                    </div>

                    {heroImages.length > 1 && (
                        <div className="absolute right-4 top-[220px] z-20 bg-black/50 text-white text-[11px] font-semibold px-2.5 py-1.5 rounded-full backdrop-blur-sm">
                            {mobilePhotoIndex + 1} / {heroImages.length}
                        </div>
                    )}

                    {/* Meta sheet — overlaps the hero */}
                    <div className="relative -mt-6 bg-background-light rounded-t-[26px] px-[18px] pt-5 pb-1">
                        <div className="flex items-center gap-2 mb-3">
                            <span className="bg-chip text-chip-ink text-[11px] font-semibold px-2.5 py-1.5 rounded-full">
                                {spot.category?.name || 'Kuliner'}
                            </span>
                            {spot.status === 'closed' && (
                                <span className="bg-red-100 text-red-600 text-[10.5px] font-bold px-2.5 py-1.5 rounded-full flex items-center gap-1">
                                    🚫 Tutup Permanen
                                </span>
                            )}
                        </div>
                        <h1 className="font-display text-[26px] font-bold leading-tight tracking-tight flex items-center gap-2">
                            {spot.name}
                            {spot.is_promoted && <span className="material-symbols-outlined text-primary fill-icon text-xl">verified</span>}
                        </h1>
                        <p className="flex items-center gap-1.5 mt-2 text-[12.5px] font-medium text-ink-500">
                            <span className="material-symbols-outlined text-base">location_on</span>
                            {spot.address || 'Semarang'}
                        </p>

                        <div className="flex mt-4 bg-surface border border-ink-300 rounded-[18px] overflow-hidden">
                            <div className="flex-1 py-3.5 px-2 text-center flex flex-col items-center gap-1.5 border-r border-ink-300">
                                <b className="font-display text-[16px] font-bold flex items-center gap-1">
                                    <span className="material-symbols-outlined text-primary text-base fill-icon">star</span>
                                    {spot.average_rating > 0 ? spot.average_rating.toString() : '-'}
                                </b>
                                <span className="text-[10.5px] font-medium text-ink-500">{spot.review_count} ulasan</span>
                            </div>
                            <div className="flex-1 py-3.5 px-2 text-center flex flex-col items-center gap-1.5 border-r border-ink-300">
                                <b className="font-display text-[16px] font-bold">Rp {Math.round(Number(spot.price) / 1000)}rb</b>
                                <span className="text-[10.5px] font-medium text-ink-500">rata-rata</span>
                            </div>
                            <div className="flex-1 py-3.5 px-2 text-center flex flex-col items-center gap-1.5">
                                <b className="font-display text-[16px] font-bold">{spot.is_promoted ? 'Promoted' : 'Reguler'}</b>
                                <span className="text-[10.5px] font-medium text-ink-500">status</span>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Top Navigation — desktop only (Selalu nempel kokoh di atas saat scroll) */}
                <header className="hidden md:block sticky top-0 z-50 bg-surface/95 backdrop-blur-md border-b border-primary/10 px-4 md:px-12 py-3 shadow-xs">
                    <div className="max-w-[1200px] mx-auto flex items-center justify-between">
                        <div className="flex items-center gap-3">
                            <button
                                type="button"
                                onClick={handleGoBack}
                                className="h-10 px-4 rounded-xl border border-ink-300 hover:border-primary bg-surface flex items-center gap-2 text-ink-800 hover:text-primary font-bold text-xs transition-all shadow-sm hover:scale-105 active:scale-95 cursor-pointer"
                                aria-label="Kembali"
                                title="Kembali"
                            >
                                <span className="material-symbols-outlined text-lg">arrow_back</span>
                                <span>Kembali</span>
                            </button>

                            <Link href="/" className="flex items-center gap-2.5 pl-2">
                                <img
                                    src="/images/javafood-logo.png?v=3"
                                    alt="JAVAFood Logo"
                                    className="h-10 w-10 rounded-xl object-contain bg-white border border-primary/20 p-0.5 shadow-sm"
                                />
                                <h2 className="font-display text-lg font-bold leading-tight tracking-tight text-ink-900">
                                    {spot.name}
                                </h2>
                            </Link>
                        </div>
                        <div className="flex gap-3 items-center">
                            {auth.user ? (
                                <span className="text-sm text-ink-500 font-medium">Hi, {auth.user.name}</span>
                            ) : (
                                <Link href="/login" className="text-sm font-bold text-primary hover:underline">Login</Link>
                            )}
                        </div>
                    </div>
                </header>

                <main className="max-w-[1200px] mx-auto w-full px-4 py-6 pb-28 md:pb-6">
                    {/* Hero Gallery — Interactive Photo Slider + Grid Toggle (Desktop) */}
                    <div className="hidden md:block mb-8">
                        <div className="flex items-center justify-between mb-3">
                            <div className="flex items-center gap-2 text-xs font-bold text-ink-600">
                                <span className="material-symbols-outlined text-primary text-base">photo_library</span>
                                <span>Slide Foto Makanan & Suasana ({heroImages.length} Foto)</span>
                            </div>
                            <div className="flex items-center gap-1.5 bg-surface border border-ink-300 p-1 rounded-xl">
                                <button
                                    type="button"
                                    onClick={() => setGalleryMode('slider')}
                                    className={`px-3 py-1 rounded-lg text-xs font-bold transition-all flex items-center gap-1 ${
                                        galleryMode === 'slider' ? 'bg-primary text-white shadow-sm' : 'text-ink-600 hover:bg-ink-100'
                                    }`}
                                >
                                    <span className="material-symbols-outlined text-[15px]">view_carousel</span>
                                    Slide Foto
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setGalleryMode('grid')}
                                    className={`px-3 py-1 rounded-lg text-xs font-bold transition-all flex items-center gap-1 ${
                                        galleryMode === 'grid' ? 'bg-primary text-white shadow-sm' : 'text-ink-600 hover:bg-ink-100'
                                    }`}
                                >
                                    <span className="material-symbols-outlined text-[15px]">grid_view</span>
                                    Grid
                                </button>
                            </div>
                        </div>

                        {galleryMode === 'slider' ? (
                            <div className="relative rounded-3xl overflow-hidden bg-ink-900 h-[430px] shadow-lg group">
                                {heroImages[desktopSlideIndex] ? (
                                    <img
                                        src={heroImages[desktopSlideIndex] || defaultFallback}
                                        alt={`${spot.name} slide ${desktopSlideIndex + 1}`}
                                        className="w-full h-full object-cover cursor-pointer transition-all duration-500"
                                        onClick={() => openLightbox(heroImages, desktopSlideIndex)}
                                        onError={(e) => {
                                            e.currentTarget.onerror = null;
                                            e.currentTarget.src = defaultFallback;
                                        }}
                                    />
                                ) : (
                                    <div className="w-full h-full flex items-center justify-center bg-ink-300">
                                        <span className="material-symbols-outlined text-ink-500 text-6xl">restaurant</span>
                                    </div>
                                )}
                                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/65 via-transparent to-black/20" />

                                {spot.is_promoted && (
                                    <div className="absolute top-4 left-4 bg-secondary text-[#241a06] px-3.5 py-1.5 rounded-xl text-xs font-extrabold uppercase tracking-wider shadow-md">
                                        ★ Pilihan Kuliner Jawa
                                    </div>
                                )}

                                <div className="absolute top-4 right-4 bg-black/55 backdrop-blur-md text-white text-xs font-bold px-3.5 py-1.5 rounded-full">
                                    Foto {desktopSlideIndex + 1} / {Math.max(1, heroImages.length)}
                                </div>

                                {heroImages.length > 1 && (
                                    <>
                                        <button
                                            type="button"
                                            onClick={() => setDesktopSlideIndex((prev) => (prev - 1 + heroImages.length) % heroImages.length)}
                                            className="absolute left-4 top-1/2 -translate-y-1/2 h-11 w-11 rounded-full bg-surface/90 hover:bg-white text-ink-900 flex items-center justify-center shadow-lg transition-transform hover:scale-105"
                                            aria-label="Slide sebelumnya"
                                        >
                                            <span className="material-symbols-outlined">chevron_left</span>
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => setDesktopSlideIndex((prev) => (prev + 1) % heroImages.length)}
                                            className="absolute right-4 top-1/2 -translate-y-1/2 h-11 w-11 rounded-full bg-surface/90 hover:bg-white text-ink-900 flex items-center justify-center shadow-lg transition-transform hover:scale-105"
                                            aria-label="Slide berikutnya"
                                        >
                                            <span className="material-symbols-outlined">chevron_right</span>
                                        </button>
                                    </>
                                )}

                                {/* Bottom Thumbnail Strip inside Slider */}
                                <div className="absolute bottom-4 left-4 right-4 flex items-end justify-between gap-4">
                                    <div className="text-white">
                                        <p className="text-xs uppercase tracking-wider text-amber-300 font-bold">
                                            {spot.category?.name || 'Kuliner Khas Jawa'}
                                        </p>
                                        <h3 className="font-display text-xl font-bold drop-shadow">{spot.name}</h3>
                                    </div>
                                    {heroImages.length > 1 && (
                                        <div className="flex gap-2">
                                            {heroImages.map((imgUrl, idx) => (
                                                <button
                                                    key={idx}
                                                    type="button"
                                                    onClick={() => setDesktopSlideIndex(idx)}
                                                    className={`h-14 w-20 rounded-xl overflow-hidden border-2 transition-all ${
                                                        idx === desktopSlideIndex
                                                            ? 'border-amber-400 scale-105 shadow-lg'
                                                            : 'border-white/40 opacity-70 hover:opacity-100'
                                                    }`}
                                                >
                                                    <img 
                                                        src={imgUrl} 
                                                        alt="thumb" 
                                                        className="w-full h-full object-cover" 
                                                        onError={(e) => {
                                                            e.currentTarget.onerror = null;
                                                            e.currentTarget.src = defaultFallback;
                                                        }}
                                                    />
                                                </button>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            </div>
                        ) : (
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 h-[300px] md:h-[430px]">
                                <div
                                    className="md:col-span-2 relative overflow-hidden rounded-2xl bg-ink-300 bg-cover bg-center cursor-pointer flex items-center justify-center"
                                    style={heroImages[0] ? { backgroundImage: `url("${heroImages[0]}")` } : undefined}
                                    onClick={() => heroImages.length > 0 && openLightbox(heroImages, 0)}
                                >
                                    {!heroImages[0] && (
                                        <span className="material-symbols-outlined text-ink-400 text-6xl">restaurant</span>
                                    )}
                                    {spot.is_promoted && (
                                        <div className="absolute top-4 left-4 bg-secondary text-[#241a06] px-3 py-1.5 rounded-lg text-[10px] font-bold uppercase tracking-wider shadow-sm">
                                            Pilihan
                                        </div>
                                    )}
                                </div>
                                <div className="hidden md:grid grid-rows-2 gap-4">
                                    <div className="relative overflow-hidden rounded-2xl bg-ink-300 bg-cover bg-center cursor-pointer flex items-center justify-center"
                                        style={heroImages[1] ? { backgroundImage: `url("${heroImages[1]}")` } : undefined}
                                        onClick={() => heroImages[1] && openLightbox(heroImages, 1)}
                                    >
                                        {!heroImages[1] && <span className="material-symbols-outlined text-ink-400 text-3xl">restaurant</span>}
                                    </div>
                                    <div className="relative overflow-hidden rounded-2xl bg-ink-300 bg-cover bg-center cursor-pointer flex items-center justify-center"
                                        style={heroImages[2] ? { backgroundImage: `url("${heroImages[2]}")` } : undefined}
                                        onClick={() => heroImages[2] && openLightbox(heroImages, 2)}
                                    >
                                        {!heroImages[2] && <span className="material-symbols-outlined text-ink-400 text-3xl">restaurant</span>}
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                        {/* Main Content */}
                        <div className="lg:col-span-2">
                            <div className="hidden md:flex flex-wrap justify-between items-start gap-4 mb-6">
                                <div>
                                    <div className="flex items-center gap-3">
                                        <h1 className="font-display text-4xl font-bold tracking-tight">{spot.name}</h1>
                                        {spot.status === 'closed' && (
                                            <span className="bg-red-100 text-red-600 text-xs font-bold px-3 py-1.5 rounded-full">
                                                🚫 Tutup Permanen
                                            </span>
                                        )}
                                        <button
                                            onClick={toggleFavorite}
                                            className="bg-surface border text-[24px] border-ink-300 w-12 h-12 rounded-full flex items-center justify-center hover:bg-ink-100 transition-colors shadow-sm"
                                        >
                                            <span className={`material-symbols-outlined leading-none m-0 p-0 ${isFavorite ? 'text-primary fill-icon' : 'text-ink-400'}`}>
                                                favorite
                                            </span>
                                        </button>
                                    </div>
                                    {spot.status === 'closed' && spot.closed_reason && (
                                        <p className="text-sm text-red-500 mt-1">Alasan: {spot.closed_reason}</p>
                                    )}
                                    <div className="flex flex-wrap items-center gap-2 mt-2">
                                        <span className="bg-chip text-chip-ink text-xs font-bold px-3 py-1 rounded-full">
                                            {spot.category?.name || 'Kuliner'}
                                        </span>
                                        {spot.tags && spot.tags.map(tag => (
                                            <span key={tag.id} className="bg-secondary/15 text-secondary-700 text-xs font-medium px-2.5 py-1 rounded-full border border-secondary/30">
                                                {tag.name}
                                            </span>
                                        ))}
                                    </div>
                                </div>
                            </div>

                            {/* Stats Bar & Polished Price Highlight */}
                            <div className="hidden md:grid grid-cols-3 gap-4 mb-8">
                                <div className="bg-surface border border-ink-300 rounded-2xl p-4 flex flex-col items-center text-center shadow-sm">
                                    <span className="material-symbols-outlined text-primary mb-1 fill-icon">star</span>
                                    <span className="font-display text-2xl font-bold">{spot.average_rating > 0 ? spot.average_rating.toString() : '4.8'}</span>
                                    <span className="text-xs text-ink-500 uppercase tracking-wider">{spot.review_count} Ulasan Komunitas</span>
                                </div>
                                <div className="bg-gradient-to-br from-amber-50 via-surface to-orange-50/70 border-2 border-primary/40 rounded-2xl p-4 flex flex-col items-center text-center shadow-sm relative overflow-hidden">
                                    <span className="bg-primary text-white text-[9px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-full mb-1">
                                        Harga Spesial Member
                                    </span>
                                    <div className="flex items-baseline gap-2">
                                        <span className="font-display text-2xl font-extrabold text-primary">
                                            Rp {Number(spot.price).toLocaleString('id-ID')}
                                        </span>
                                        <span className="text-xs text-ink-500 font-medium line-through">
                                            Rp {Math.round(Number(spot.price) * 1.15).toLocaleString('id-ID')}
                                        </span>
                                    </div>
                                    <span className="text-[11.5px] text-ink-600 font-medium mt-0.5">Rata-rata per Porsi · Termasuk Promo</span>
                                </div>
                                <div className="bg-surface border border-ink-300 rounded-2xl p-4 flex flex-col items-center text-center shadow-sm">
                                    <span className="material-symbols-outlined text-primary mb-1">restaurant_menu</span>
                                    <span className="font-display text-2xl font-bold">{menuList.length} Menu</span>
                                    <span className="text-xs text-ink-600 font-bold uppercase tracking-wider">Hidangan Khas Jawa</span>
                                </div>
                            </div>

                            {/* Cerita di Balik Masakan (2 Kalimat Kisah & Warisan Rasa) */}
                            <div className="mb-10 bg-gradient-to-br from-surface to-ink-100/60 border border-primary/25 rounded-3xl p-5 md:p-7 shadow-sm">
                                <div className="inline-flex items-center gap-2 text-xs font-black uppercase tracking-wider text-primary bg-primary/10 px-3 py-1 rounded-full mb-3">
                                    <span className="material-symbols-outlined text-[16px]">auto_stories</span>
                                    <span>Cerita di Balik Masakan Ini</span>
                                </div>
                                <h3 className="font-display text-xl md:text-2xl font-black text-ink-900 mb-3">
                                    Kisah &amp; Warisan Rasa {spot.name}
                                </h3>
                                <p className="text-ink-800 text-sm md:text-base leading-relaxed font-medium italic border-l-4 border-primary pl-4 py-1">
                                    "{spot.description}"
                                </p>
                            </div>

                            {/* Slide Foto Makanan, Menu & Daftar Harga yang Dipernis */}
                            <div className="mb-12 bg-surface border border-ink-300 rounded-3xl p-5 md:p-6 shadow-sm">
                                <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
                                    <div>
                                        <div className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-primary bg-primary/10 px-2.5 py-1 rounded-full mb-1">
                                            <span className="material-symbols-outlined text-[14px]">menu_book</span>
                                            Slide Menu & Daftar Harga
                                        </div>
                                        <h3 className="font-display text-xl font-bold text-ink-900">
                                            Menu Andalan & Harga Spesial
                                        </h3>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <button
                                            type="button"
                                            onClick={() => scrollMenuSlider('left')}
                                            className="h-9 w-9 rounded-full border border-ink-300 bg-background-light hover:bg-primary hover:text-white flex items-center justify-center transition-colors"
                                            aria-label="Geser menu ke kiri"
                                        >
                                            <span className="material-symbols-outlined text-lg">chevron_left</span>
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => scrollMenuSlider('right')}
                                            className="h-9 w-9 rounded-full border border-ink-300 bg-background-light hover:bg-primary hover:text-white flex items-center justify-center transition-colors"
                                            aria-label="Geser menu ke kanan"
                                        >
                                            <span className="material-symbols-outlined text-lg">chevron_right</span>
                                        </button>
                                    </div>
                                </div>

                                <div
                                    ref={menuSliderRef}
                                    className="flex gap-4 overflow-x-auto no-scrollbar snap-x snap-mandatory pb-2"
                                >
                                    {menuList.map((item, idx) => {
                                        const menuImg = item.image || heroImages[idx % Math.max(1, heroImages.length)] || '';
                                        const waOrderText = encodeURIComponent(
                                            `Halo ${spot.name}, saya melihat menu "${item.name}" (Rp ${Number(item.price).toLocaleString('id-ID')}) di JAVAFood dan ingin memesan...`
                                        );
                                        return (
                                            <div
                                                key={idx}
                                                className="flex-none w-[265px] sm:w-[285px] snap-start rounded-2xl border border-ink-300 bg-background-light overflow-hidden flex flex-col justify-between hover:shadow-md transition-all group"
                                            >
                                                <div>
                                                    <div className="relative h-40 w-full bg-ink-200 overflow-hidden">
                                                        {menuImg ? (
                                                            <img
                                                                src={menuImg}
                                                                alt={item.name}
                                                                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                                                                onError={(e) => {
                                                                    e.currentTarget.onerror = null;
                                                                    e.currentTarget.src = defaultFallback;
                                                                }}
                                                            />
                                                        ) : (
                                                            <img
                                                                src={defaultFallback}
                                                                alt={item.name}
                                                                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                                                            />
                                                        )}
                                                        {item.badge && (
                                                            <span className="absolute top-2.5 left-2.5 bg-ink-900/85 text-amber-300 text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-1 rounded-full backdrop-blur-sm">
                                                                {item.badge}
                                                            </span>
                                                        )}
                                                    </div>
                                                    <div className="p-4">
                                                        <h4 className="font-display font-bold text-sm text-ink-900 leading-snug">
                                                            {item.name}
                                                        </h4>
                                                        {item.desc && (
                                                            <p className="text-xs text-ink-500 mt-1.5 leading-relaxed line-clamp-2">
                                                                {item.desc}
                                                            </p>
                                                        )}
                                                    </div>
                                                </div>

                                                <div className="px-4 pb-4 pt-2 border-t border-ink-200/80 flex items-center justify-between gap-2">
                                                    <div>
                                                        <span className="text-[10px] font-extrabold uppercase tracking-wider text-ink-600 block">
                                                            Harga Porsi
                                                        </span>
                                                        <div className="flex items-baseline gap-1.5">
                                                            <span className="font-display font-extrabold text-base text-primary">
                                                                Rp {Number(item.price).toLocaleString('id-ID')}
                                                            </span>
                                                            {item.original_price && (
                                                                <span className="text-[11px] text-ink-500 font-medium line-through">
                                                                    Rp {Number(item.original_price).toLocaleString('id-ID')}
                                                                </span>
                                                            )}
                                                        </div>
                                                    </div>

                                                    <a
                                                        href={`https://wa.me/${waNumber}?text=${waOrderText}`}
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#25D366] hover:opacity-90 text-white text-xs font-bold shadow-sm transition-all"
                                                    >
                                                        <WhatsAppIcon size={15} />
                                                        Pesan
                                                    </a>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>

                            {/* Reviews Section */}
                            <div className="mb-12" ref={reviewSectionRef}>
                                <div className="flex justify-between items-center mb-6">
                                    <h3 className="font-display text-2xl font-bold">Ulasan ({spot.review_count})</h3>
                                    {auth.user ? (
                                        <button
                                            onClick={() => setShowReviewForm(!showReviewForm)}
                                            className="text-primary font-bold flex items-center gap-1 hover:underline px-4 py-2 rounded-lg hover:bg-primary/5 transition-colors"
                                        >
                                            <span className="material-symbols-outlined text-[18px]">add_a_photo</span>
                                            Tulis Ulasan
                                        </button>
                                    ) : (
                                        <Link href="/login" className="text-primary font-bold flex items-center gap-1 hover:underline">
                                            Login untuk review <span className="material-symbols-outlined">login</span>
                                        </Link>
                                    )}
                                </div>

                                {/* Review Form */}
                                {showReviewForm && auth.user && (
                                    <div className="bg-surface rounded-2xl p-6 mb-8 border border-ink-200 shadow-sm mt-4">
                                        <h4 className="font-display font-bold text-lg mb-4 flex items-center gap-2">
                                            <div className="h-8 w-8 rounded-full bg-primary/10 text-primary flex items-center justify-center">
                                                {auth.user.name.charAt(0)}
                                            </div>
                                            Pengalaman Anda di {spot.name}?
                                        </h4>
                                        <form onSubmit={submitReview} className="space-y-5">
                                            <div>
                                                <label className="block text-sm font-bold text-ink-700 mb-2">Beri Rating</label>
                                                <div className="flex gap-2">
                                                    {[1, 2, 3, 4, 5].map((star) => (
                                                        <button
                                                            key={star}
                                                            type="button"
                                                            onClick={() => reviewForm.setData('rating', star)}
                                                            className={`text-3xl transition-transform hover:scale-110 ${
                                                                star <= reviewForm.data.rating ? 'text-yellow-400' : 'text-ink-200'
                                                            }`}
                                                        >
                                                            ★
                                                        </button>
                                                    ))}
                                                </div>
                                            </div>
                                            <div>
                                                <label className="block text-sm font-bold text-ink-700 mb-2">Cerita Anda</label>
                                                <textarea
                                                    value={reviewForm.data.comment}
                                                    onChange={(e) => reviewForm.setData('comment', e.target.value)}
                                                    rows={4}
                                                    className="w-full px-4 py-3 rounded-xl border border-ink-200 text-sm focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-shadow bg-ink-50 focus:bg-surface"
                                                    placeholder="Bagikan detil makanan, suasana, dan pelayanan toko ini..."
                                                    required
                                                />
                                                {reviewForm.errors.comment && <p className="text-red-500 text-xs mt-1 font-medium">{reviewForm.errors.comment}</p>}
                                            </div>

                                            {/* Photo Upload Section */}
                                            <div>
                                                <label className="block text-sm font-bold text-ink-700 mb-2">Tambah Foto</label>
                                                
                                                {/* Previews Array */}
                                                {previewImages.length > 0 && (
                                                    <div className="flex flex-wrap gap-3 mb-3">
                                                        {previewImages.map((src, idx) => (
                                                            <div key={idx} className="relative h-20 w-20 rounded-lg overflow-hidden border border-ink-200 shadow-sm group">
                                                                <img src={src} alt="preview" className="w-full h-full object-cover" />
                                                                <button
                                                                    type="button"
                                                                    onClick={() => removePhoto(idx)}
                                                                    className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                                                                >
                                                                    <span className="material-symbols-outlined text-white text-[20px]">delete</span>
                                                                </button>
                                                            </div>
                                                        ))}
                                                    </div>
                                                )}

                                                <label className="inline-flex items-center gap-2 px-4 py-2 border-2 border-dashed border-primary/30 rounded-lg text-primary hover:bg-primary/5 focus-within:ring-2 focus-within:ring-primary focus-within:ring-offset-2 transition-colors cursor-pointer group">
                                                    <span className="material-symbols-outlined group-hover:scale-110 transition-transform">add_photo_alternate</span>
                                                    <span className="text-sm font-bold">{previewImages.length > 0 ? 'Tambah Foto Lain' : 'Upload Foto'}</span>
                                                    <input 
                                                        type="file" 
                                                        multiple 
                                                        accept="image/*"
                                                        className="hidden"
                                                        onChange={handleFileChange}
                                                    />
                                                </label>
                                                {reviewForm.errors.photos && <p className="text-red-500 text-xs mt-1 font-medium">{reviewForm.errors.photos}</p>}
                                            </div>

                                            <div className="flex gap-3 pt-2">
                                                <button
                                                    type="submit"
                                                    disabled={reviewForm.processing}
                                                    className="px-6 py-2.5 bg-primary text-white rounded-lg font-bold text-sm tracking-wide hover:bg-primary/90 transition-all focus:ring-4 focus:ring-primary/20 disabled:bg-primary/50"
                                                >
                                                    {reviewForm.processing ? 'Mengirim...' : 'Posting Ulasan'}
                                                </button>
                                                <button
                                                    type="button"
                                                    disabled={reviewForm.processing}
                                                    onClick={() => setShowReviewForm(false)}
                                                    className="px-6 py-2.5 border border-ink-200 text-ink-600 rounded-lg font-bold text-sm hover:bg-ink-50 transition-all focus:ring-4 focus:ring-ink-100"
                                                >
                                                    Batal
                                                </button>
                                            </div>
                                        </form>
                                    </div>
                                )}

                                {/* Review List */}
                                <div className="space-y-6">
                                    {spot.reviews.length > 0 ? (
                                        spot.reviews.map((review) => (
                                            <div key={review.id} className="bg-surface rounded-xl border border-ink-100 p-5 shadow-sm hover:shadow-md transition-shadow">
                                                <div className="flex items-start justify-between mb-3">
                                                    <div className="flex items-center gap-3">
                                                        <div className="h-10 w-10 rounded-full bg-gradient-to-br from-primary/20 to-primary/5 flex items-center justify-center text-primary font-bold shadow-sm">
                                                            {review.user.name.charAt(0)}
                                                        </div>
                                                        <div>
                                                            <div className="flex items-center gap-2 flex-wrap">
                                                                <p className="font-bold text-sm text-ink-900">{review.user.name}</p>
                                                                {review.user.role === 'admin' ? (
                                                                    <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-950 border border-amber-300 text-[10px] font-extrabold">
                                                                        Kurator Admin
                                                                    </span>
                                                                ) : review.user.subscription_tier === 'paid' ? (
                                                                    <span className="px-2 py-0.5 rounded-full bg-primary/10 text-primary border border-primary/25 text-[10px] font-extrabold">
                                                                        ★ Member JAVAFood
                                                                    </span>
                                                                ) : null}
                                                            </div>
                                                            <p className="text-xs text-ink-500 font-semibold">{timeAgo(review.created_at)}</p>
                                                        </div>
                                                    </div>
                                                    <div className="flex items-center gap-1">
                                                        {[...Array(5)].map((_, i) => (
                                                            <span key={i} className={`text-lg md:text-xl leading-none ${i < review.rating ? 'text-amber-500' : 'text-ink-300'}`}>★</span>
                                                        ))}
                                                        {review.is_verified && (
                                                            <span className="ml-2 text-[10px] bg-green-50 text-green-600 border border-green-200/50 px-2 py-0.5 rounded-full font-bold uppercase tracking-wider">Terverifikasi</span>
                                                        )}
                                                    </div>
                                                </div>
                                                <p className="text-ink-600 text-sm leading-relaxed mb-4">{review.comment}</p>

                                                {/* Edit Review Button & Form */}
                                                {auth.user && auth.user.id === review.user.id && review.is_editable && (
                                                    editingReviewId === review.id ? (
                                                        <form onSubmit={submitEditReview} className="bg-ink-50 rounded-xl p-4 mb-4 border border-ink-200">
                                                            <div className="flex items-center gap-1 mb-3">
                                                                {[1, 2, 3, 4, 5].map(star => (
                                                                    <button
                                                                        key={star}
                                                                        type="button"
                                                                        onClick={() => editForm.setData('rating', star)}
                                                                        className={`text-lg ${star <= editForm.data.rating ? 'text-yellow-400' : 'text-ink-200'}`}
                                                                    >★</button>
                                                                ))}
                                                            </div>
                                                            <textarea
                                                                value={editForm.data.comment}
                                                                onChange={e => editForm.setData('comment', e.target.value)}
                                                                className="w-full p-3 text-sm border border-ink-200 rounded-lg resize-none"
                                                                rows={3}
                                                            />
                                                            <div className="flex gap-2 mt-2">
                                                                <button type="submit" disabled={editForm.processing} className="px-4 py-2 text-xs font-bold bg-primary text-white rounded-lg">
                                                                    {editForm.processing ? '⏳...' : '💾 Simpan'}
                                                                </button>
                                                                <button type="button" onClick={() => setEditingReviewId(null)} className="px-4 py-2 text-xs font-bold bg-ink-200 text-ink-600 rounded-lg">
                                                                    Batal
                                                                </button>
                                                            </div>
                                                        </form>
                                                    ) : (
                                                        <button
                                                            onClick={() => startEditReview(review)}
                                                            className="text-xs text-blue-500 font-medium hover:underline mb-4"
                                                        >
                                                            ✏️ Edit Review (tersedia 24 jam)
                                                        </button>
                                                    )
                                                )}
                                                
                                                {/* Official Owner Reply (Balasan Resmi Pemilik Toko / Merchant) */}
                                                {review.owner_reply && replyingReviewId !== review.id && (
                                                    <div className="mt-3 p-3.5 rounded-xl bg-emerald-50/90 border border-emerald-200 text-xs">
                                                        <div className="flex items-center justify-between mb-1">
                                                            <span className="font-extrabold text-emerald-900 flex items-center gap-1.5">
                                                                <span className="material-symbols-outlined text-sm text-emerald-600">verified</span>
                                                                Balasan Resmi Pemilik Toko ({spot.name})
                                                            </span>
                                                            {(auth.user?.role === 'merchant' || auth.user?.role === 'admin') && (
                                                                <button
                                                                    type="button"
                                                                    onClick={() => {
                                                                        setReplyingReviewId(review.id);
                                                                        setOwnerReplyText(review.owner_reply || '');
                                                                    }}
                                                                    className="text-[11px] font-bold text-primary hover:underline"
                                                                >
                                                                    Ubah Balasan
                                                                </button>
                                                            )}
                                                        </div>
                                                        <p className="text-emerald-950 leading-relaxed">{review.owner_reply}</p>
                                                    </div>
                                                )}

                                                {(auth.user?.role === 'merchant' || auth.user?.role === 'admin') && (
                                                    replyingReviewId === review.id ? (
                                                        <div className="mt-3 p-3 rounded-xl bg-ink-50 border border-ink-200 space-y-2">
                                                            <textarea
                                                                rows={2}
                                                                value={ownerReplyText}
                                                                onChange={(e) => setOwnerReplyText(e.target.value)}
                                                                placeholder="Tulis balasan resmi pemilik toko untuk pelanggan..."
                                                                className="w-full px-3 py-2 rounded-lg border border-ink-300 text-xs bg-surface"
                                                            />
                                                            <div className="flex gap-2">
                                                                <button
                                                                    type="button"
                                                                    onClick={() => submitOwnerReply(review.id)}
                                                                    className="px-3 py-1.5 rounded-lg bg-primary text-white text-xs font-bold"
                                                                >
                                                                    Kirim Balasan Pemilik
                                                                </button>
                                                                <button
                                                                    type="button"
                                                                    onClick={() => setReplyingReviewId(null)}
                                                                    className="px-3 py-1.5 rounded-lg border border-ink-300 text-ink-600 text-xs font-bold"
                                                                >
                                                                    Batal
                                                                </button>
                                                            </div>
                                                        </div>
                                                    ) : (
                                                        !review.owner_reply && (
                                                            <button
                                                                type="button"
                                                                onClick={() => {
                                                                    setReplyingReviewId(review.id);
                                                                    setOwnerReplyText(
                                                                        `Matur nuwun sanget Kak ${review.user?.name || ''} sudah mampir ke ${spot.name}! Ditunggu kedatangannya kembali bersama keluarga ya 🙏`
                                                                    );
                                                                }}
                                                                className="mt-2 inline-flex items-center gap-1 text-xs font-bold text-emerald-700 hover:underline"
                                                            >
                                                                <span className="material-symbols-outlined text-sm">reply</span>
                                                                Balas Ulasan (Pemilik Toko)
                                                            </button>
                                                        )
                                                    )
                                                )}

                                                {/* Review Photos */}
                                                {review.media && review.media.length > 0 && (
                                                    <div className="flex flex-wrap gap-2 mt-3">
                                                        {review.media.map((image: any, idx: number) => {
                                                            const photoUrl = image.original_url || '';
                                                            const allPhotoUrls = review.media!.map((m: any) => m.original_url || '');
                                                            return (
                                                                <button
                                                                    key={image.id}
                                                                    type="button"
                                                                    onClick={() => openLightbox(allPhotoUrls, idx)}
                                                                    className="relative h-24 w-24 md:h-28 md:w-28 rounded-xl overflow-hidden border-2 border-ink-200/60 cursor-pointer focus:ring-2 focus:ring-primary focus:outline-none group bg-ink-100 shadow-sm hover:shadow-md transition-all"
                                                                >
                                                                    <img 
                                                                        src={photoUrl}
                                                                        alt={`Foto ulasan ${idx + 1}`}
                                                                        className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                                                                    />
                                                                    <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity"></div>
                                                                    <div className="absolute bottom-1 right-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                                                        <span className="material-symbols-outlined text-white text-[16px] drop-shadow-lg">zoom_in</span>
                                                                    </div>
                                                                </button>
                                                            );
                                                        })}
                                                    </div>
                                                )}
                                            </div>
                                        ))
                                    ) : (
                                        <div className="text-center py-16 bg-ink-50/50 border border-dashed border-ink-200 rounded-2xl">
                                            <span className="material-symbols-outlined text-5xl text-ink-300 mb-3 block">rate_review</span>
                                            <p className="text-ink-700 font-bold">Belum ada ulasan untuk tempat ini.</p>
                                            <p className="text-ink-600 text-sm mt-1">Jadilah yang pertama menceritakan pengalaman Anda!</p>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>

                        {/* Sidebar */}
                        <div className="lg:col-span-1 space-y-6">
                            {/* Clickable Direct Contact & Social Channels (WA, Tele, X, IG) + CS Coordination */}
                            <div className="bg-surface rounded-2xl border border-ink-300 p-5 shadow-sm">
                                <h3 className="font-display font-bold text-lg mb-1.5 flex items-center gap-2 text-ink-900">
                                    <span className="material-symbols-outlined text-primary">contact_phone</span>
                                    Kontak & Media Sosial
                                </h3>
                                <p className="text-xs text-ink-500 mb-4 leading-relaxed">
                                    Hubungi tempat ini atau tanyakan ketersediaan menu lewat kanal berikut:
                                </p>
                                <div className="grid grid-cols-2 gap-2.5 mb-3">
                                    <a
                                        href={spot.social_links?.whatsapp ? `https://wa.me/${spot.social_links.whatsapp.replace(/[^0-9]/g, '')}?text=${encodeURIComponent(`Halo ${spot.name}, saya dari JAVAFood ingin tanya info menu & ketersediaan tempat...`)}` : 'https://whatsapp.com/channel/0029VbDtLar0QeamTbcJme1F'}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="flex items-center gap-2 p-2.5 rounded-xl bg-[#25D366]/15 hover:bg-[#25D366] text-[#128C7E] hover:text-white font-bold text-xs transition-all border border-[#25D366]/30"
                                        title="WhatsApp JAVAFood"
                                    >
                                        <WhatsAppIcon size={17} />
                                        <span>WhatsApp</span>
                                    </a>
                                    <a
                                        href={spot.social_links?.telegram ? (spot.social_links.telegram.startsWith('http') ? spot.social_links.telegram : `https://t.me/${spot.social_links.telegram.replace(/^@/, '')}`) : 'https://t.me/+6281575885658'}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="flex items-center gap-2 p-2.5 rounded-xl bg-[#0088cc]/15 hover:bg-[#0088cc] text-[#0088cc] hover:text-white font-bold text-xs transition-all border border-[#0088cc]/30"
                                        title="Telegram JavaFood (+62 815 7588 5658)"
                                    >
                                        <TelegramIcon size={17} />
                                        <span>Telegram</span>
                                    </a>
                                    <a
                                        href={spot.social_links?.threads ? (spot.social_links.threads.startsWith('http') ? spot.social_links.threads : `https://www.threads.com/@${spot.social_links.threads.replace(/^@/, '')}`) : 'https://www.threads.com/@javafood_technopreunership'}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="flex items-center gap-2 p-2.5 rounded-xl bg-ink-900/10 hover:bg-ink-900 text-ink-900 hover:text-white font-bold text-xs transition-all border border-ink-300"
                                        title="Threads @javafood_technopreunership"
                                    >
                                        <ThreadsIcon size={16} />
                                        <span>Threads</span>
                                    </a>
                                    <a
                                        href={spot.social_links?.instagram ? (spot.social_links.instagram.startsWith('http') ? spot.social_links.instagram : `https://instagram.com/${spot.social_links.instagram.replace(/^@/, '')}`) : 'https://www.instagram.com/java_food_technopreunership?utm_source=qr&exln=MXJsdWs4dnIxMjI4YQ=='}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="flex items-center gap-2 p-2.5 rounded-xl bg-pink-500/10 hover:bg-pink-600 text-pink-600 hover:text-white font-bold text-xs transition-all border border-pink-300"
                                        title="Instagram @java_food_technopreunership"
                                    >
                                        <InstagramIcon size={17} />
                                        <span>Instagram</span>
                                    </a>
                                </div>
                                <button
                                    type="button"
                                    onClick={openCsCoordination}
                                    className="w-full py-2.5 px-4 rounded-xl bg-primary text-white font-bold text-xs hover:bg-primary/90 transition-all flex items-center justify-center gap-2 shadow-sm"
                                >
                                    <span className="material-symbols-outlined text-[18px]">support_agent</span>
                                    Hubungi CS JAVAFood
                                </button>
                            </div>

                            {/* Membership & Bonus Buah Tangan Card */}
                            <div
                                className="rounded-2xl p-5 text-white shadow-md"
                                style={{
                                    background: 'linear-gradient(135deg, #78350f 0%, #b45309 65%, #d97706 100%)',
                                }}
                            >
                                <div className="flex items-center gap-2 text-amber-300 text-xs font-extrabold uppercase tracking-wider mb-1">
                                    <span className="material-symbols-outlined text-base">redeem</span>
                                    Membership
                                </div>
                                <h4 className="font-display font-bold text-base leading-snug">
                                    Buah Tangan & Layanan CS Prioritas
                                </h4>
                                <p className="text-xs text-white/85 mt-1.5 leading-relaxed mb-4">
                                    Langganan mulai Rp 29.000/bulan untuk klaim buah tangan khas Jawa, panduan SEO toko, dan layanan CS tanpa batas.
                                </p>
                                <Link
                                    href={auth?.user?.subscription_tier === 'paid' ? '/membership' : '/profile'}
                                    className="block w-full py-2.5 rounded-xl bg-amber-300 hover:bg-amber-200 text-amber-950 font-extrabold text-xs text-center transition-all"
                                >
                                    {auth?.user?.subscription_tier === 'paid'
                                        ? 'Buka Membership'
                                        : 'Lihat Paket di Profil'}
                                </Link>
                            </div>

                            {/* Map */}
                            <div className="bg-surface rounded-xl border border-primary/10 p-5 shadow-sm">
                                <h3 className="font-display font-bold text-lg mb-4 flex items-center gap-2">
                                    <span className="material-symbols-outlined text-primary">location_on</span>
                                    Lokasi
                                </h3>
                                <div className="w-full h-48 rounded-lg overflow-hidden relative mb-4 border border-ink-200">
                                    <MapContainer center={[lat, lng]} zoom={16} keyboard={false} preferCanvas style={{ height: '100%', width: '100%' }} scrollWheelZoom={false}>
                                        <TileLayer url="https://mt1.google.com/vt/lyrs=m&x={x}&y={y}&z={z}" attribution="&copy; Google Maps" />
                                        <Marker position={[lat, lng]}>
                                            <Popup>{spot.name}</Popup>
                                        </Marker>
                                    </MapContainer>
                                </div>
                                <p className="font-bold text-ink-900">{spot.name}</p>
                                <p className="text-ink-500 text-sm mb-4">Semarang, Jawa Tengah</p>
                                <a
                                    href={`https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="block w-full py-2.5 bg-ink-100 rounded-lg font-bold text-ink-700 text-sm hover:bg-primary hover:text-white hover:shadow-md transition-all text-center focus:ring-4 focus:ring-primary/20"
                                >
                                    Dapatkan Arah Google Maps
                                </a>
                            </div>

                            {/* Info */}
                            <div className="bg-surface rounded-xl border border-primary/10 p-5 shadow-sm">
                                <h3 className="font-display font-bold text-lg mb-4 flex items-center gap-2">
                                    <span className="material-symbols-outlined text-primary">info</span>
                                    Info Singkat
                                </h3>
                                <div className="space-y-4 text-sm">
                                    <div className="flex justify-between items-center pb-3 border-b border-ink-100">
                                        <span className="text-ink-500 flex items-center gap-1.5 font-medium"><span className="material-symbols-outlined text-[16px]">category</span> Kategori</span>
                                        <span className="font-bold text-ink-800">{spot.category?.name || '-'}</span>
                                    </div>
                                    <div className="flex justify-between items-center pb-3 border-b border-ink-100">
                                        <span className="text-ink-500 flex items-center gap-1.5 font-medium"><span className="material-symbols-outlined text-[16px]">payments</span> Harga Perkiraan</span>
                                        <span className="font-bold text-primary">Rp {Number(spot.price).toLocaleString('id-ID')}</span>
                                    </div>
                                    <div className="flex justify-between items-center">
                                        <span className="text-ink-500 flex items-center gap-1.5 font-medium"><span className="material-symbols-outlined text-[16px]">verified</span> Status</span>
                                        <span className={`font-bold text-[11px] px-2 py-1 rounded-md uppercase tracking-wider ${spot.is_promoted ? 'bg-primary/10 text-primary' : 'bg-ink-100 text-ink-500'}`}>
                                            {spot.is_promoted ? 'Promoted' : 'Reguler'}
                                        </span>
                                    </div>
                                </div>
                            </div>

                            {/* Kontrol Langsung Admin (Admin Only) */}
                            {auth.user?.role === 'admin' && (
                                <div className="bg-surface rounded-xl border border-secondary-300 p-5 shadow-sm">
                                    <div className="flex items-center gap-1.5 text-secondary-700 text-[11px] font-extrabold uppercase tracking-wider mb-1">
                                        <span className="material-symbols-outlined text-sm">admin_panel_settings</span>
                                        Kontrol Admin
                                    </div>
                                    <h3 className="font-display font-bold text-base mb-2 text-ink-900">
                                        Kelola Tempat Ini
                                    </h3>
                                    <p className="text-xs text-ink-500 mb-3 leading-relaxed">
                                        Ubah data tempat kuliner di Panel Admin atau perbarui status operasionalnya.
                                    </p>
                                    <div className="space-y-2">
                                        <Link
                                            href="/admin/dashboard"
                                            className="flex items-center justify-center gap-1.5 w-full py-2 bg-secondary-600 hover:bg-secondary-700 text-white rounded-lg font-bold text-xs transition-all text-center"
                                        >
                                            <span className="material-symbols-outlined text-sm">dashboard</span>
                                            Panel Admin
                                        </Link>
                                        {spot.status !== 'closed' && (
                                            isReportingClose ? (
                                                <form onSubmit={handleReportCloseSubmit} className="space-y-2 pt-2">
                                                    <textarea
                                                        value={reportReason}
                                                        onChange={e => setReportReason(e.target.value)}
                                                        placeholder="Alasan penutupan..."
                                                        rows={2}
                                                        className="w-full px-3 py-2 text-xs border border-ink-200 rounded-lg outline-none focus:ring-1 focus:ring-red-500"
                                                        required
                                                    />
                                                    <div className="flex gap-2">
                                                        <button type="submit" style={{ padding: '6px 12px', fontSize: 12, fontWeight: 700, borderRadius: 8, background: '#ef4444', color: '#fff', border: 'none', cursor: 'pointer' }}>
                                                            Simpan
                                                        </button>
                                                        <button type="button" onClick={() => setIsReportingClose(false)} style={{ padding: '6px 12px', fontSize: 12, fontWeight: 700, borderRadius: 8, background: '#e2e8f0', color: '#475569', border: 'none', cursor: 'pointer' }}>
                                                            Batal
                                                        </button>
                                                    </div>
                                                </form>
                                            ) : (
                                                <button
                                                    onClick={() => setIsReportingClose(true)}
                                                    className="w-full py-2 bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 rounded-lg font-bold text-xs transition-all text-center"
                                                >
                                                    Tandai Tutup Permanen
                                                </button>
                                            )
                                        )}
                                    </div>
                                </div>
                            )}

                            {spot.status === 'pending_close' && (
                                <div className="bg-orange-50 border border-orange-200 rounded-xl p-5 text-center">
                                    <span className="material-symbols-outlined text-orange-500 text-3xl mb-2">hourglass_empty</span>
                                    <h4 className="font-bold text-orange-800 text-sm mb-1">Laporan Penutupan Diproses</h4>
                                    <p className="text-xs text-orange-600 leading-relaxed">
                                        Tempat ini telah dilaporkan tutup permanen. Tim admin sedang memverifikasi laporan ini.
                                    </p>
                                </div>
                            )}
                        </div>
                    </div>
                </main>

                {/* Sticky action bar — mobile only */}
                <div className="md:hidden fixed left-0 right-0 bottom-0 z-40 bg-surface border-t border-ink-300 px-4 pt-3 flex gap-2.5" style={{ paddingBottom: 'calc(env(safe-area-inset-bottom, 0px) + 12px)' }}>
                    <a
                        href={`https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="w-[52px] h-[50px] rounded-2xl border-[1.5px] border-ink-300 bg-background-light flex items-center justify-center text-ink-900 shrink-0"
                        aria-label="Rute"
                    >
                        <span className="material-symbols-outlined text-2xl">directions</span>
                    </a>
                    {auth.user ? (
                        <button
                            onClick={scrollToReviews}
                            className="flex-1 h-[50px] rounded-2xl bg-primary text-white font-bold text-[15px] flex items-center justify-center gap-2"
                        >
                            <span className="material-symbols-outlined text-lg">rate_review</span>
                            Tulis Ulasan
                        </button>
                    ) : (
                        <Link
                            href="/login"
                            className="flex-1 h-[50px] rounded-2xl bg-primary text-white font-bold text-[15px] flex items-center justify-center gap-2"
                        >
                            <span className="material-symbols-outlined text-lg">login</span>
                            Login untuk Ulasan
                        </Link>
                    )}
                </div>

                {/* Footer */}
                <footer className="mt-20 border-t border-primary/10 bg-surface py-10 px-4">
                    <div className="max-w-[1200px] mx-auto flex flex-col items-center gap-4 text-center">
                        <div className="flex items-center gap-2.5">
                            <img
                                src="/favicon-32x32.png"
                                alt="JAVAFood Logo"
                                className="h-8 w-8 rounded-lg object-contain bg-white border border-primary/20 p-0.5 shadow-sm"
                            />
                            <span className="font-bold">JAVAFood Explorer</span>
                        </div>
                        <div className="text-ink-500 text-sm">
                            © {new Date().getFullYear()} JAVAFood Explorer. All rights reserved.
                        </div>
                    </div>
                </footer>

                {/* Fullscreen Full-width Lightbox overlay */}
                {lightboxImages.length > 0 && (
                    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/95 backdrop-blur-sm animate-in fade-in duration-200">
                        {/* Close button */}
                        <button
                            onClick={closeLightbox}
                            className="absolute top-4 right-4 md:top-6 md:right-6 text-white/70 hover:text-white bg-black/20 hover:bg-black/50 p-2 rounded-full backdrop-blur-md transition-all z-10"
                        >
                            <span className="material-symbols-outlined text-3xl leading-none">close</span>
                        </button>

                        {/* Image Counter */}
                        <div className="absolute top-4 left-4 md:top-6 md:left-6 text-white/90 font-medium text-sm bg-black/40 px-4 py-1.5 rounded-full backdrop-blur-md">
                            {currentLightboxIndex + 1} / {lightboxImages.length}
                        </div>

                        {/* Prev button */}
                        {lightboxImages.length > 1 && (
                            <button
                                onClick={prevImage}
                                className="absolute left-2 md:left-8 text-white/50 hover:text-white bg-black/20 hover:bg-black/60 p-3 md:p-4 rounded-full backdrop-blur-md transition-all drop-shadow-lg z-[110] hidden md:flex"
                            >
                                <span className="material-symbols-outlined text-4xl leading-none">chevron_left</span>
                            </button>
                        )}

                        {/* Clickable Image Area container (Click left half for prev, right half for next on mobile) */}
                        <div 
                            className="relative w-full h-[85vh] flex items-center justify-center px-0 md:px-24"
                            onClick={closeLightbox}
                        >
                            <img
                                src={lightboxImages[currentLightboxIndex] || defaultFallback}
                                alt="Galeri Ulasan"
                                className="max-w-full max-h-full object-contain drop-shadow-2xl select-none animate-in zoom-in-95 duration-300"
                                onError={(e) => {
                                    e.currentTarget.onerror = null;
                                    e.currentTarget.src = defaultFallback;
                                }}
                                onClick={(e) => {
                                    e.stopPropagation(); // Prevent close on image click
                                    if (lightboxImages.length > 1) {
                                        // Allow clicking right half of image to go next
                                        const rect = e.currentTarget.getBoundingClientRect();
                                        const x = e.clientX - rect.left;
                                        if (x > rect.width / 2) nextImage(e);
                                        else prevImage(e);
                                    }
                                }} 
                            />

                            {/* Mobile tap areas for Prev/Next */}
                            {lightboxImages.length > 1 && (
                                <>
                                    <div className="absolute top-0 bottom-0 left-0 w-1/3 z-20 md:hidden" onClick={prevImage}></div>
                                    <div className="absolute top-0 bottom-0 right-0 w-1/3 z-20 md:hidden" onClick={nextImage}></div>
                                </>
                            )}
                        </div>

                        {/* Next button */}
                        {lightboxImages.length > 1 && (
                            <button
                                onClick={nextImage}
                                className="absolute right-2 md:right-8 text-white/50 hover:text-white bg-black/20 hover:bg-black/60 p-3 md:p-4 rounded-full backdrop-blur-md transition-all drop-shadow-lg z-[110] hidden md:flex"
                            >
                                <span className="material-symbols-outlined text-4xl leading-none">chevron_right</span>
                            </button>
                        )}
                        
                        {/* Filmstrip at bottom */}
                        {lightboxImages.length > 1 && (
                            <div className="absolute bottom-6 left-0 right-0 flex justify-center gap-2 px-4 overflow-x-auto pb-4">
                                {lightboxImages.map((src, idx) => (
                                    <button
                                        key={idx}
                                        onClick={(e) => { e.stopPropagation(); setCurrentLightboxIndex(idx); }}
                                        className={`relative h-12 w-12 md:h-16 md:w-16 flex-shrink-0 rounded-md overflow-hidden transition-all ${
                                            idx === currentLightboxIndex ? 'ring-2 ring-white scale-110 shadow-lg opacity-100' : 'opacity-40 hover:opacity-100'
                                        }`}
                                    >
                                        <img src={src} className="w-full h-full object-cover" alt={`Thumb ${idx}`} />
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>
                )}
            </div>
        </>
    );
}
