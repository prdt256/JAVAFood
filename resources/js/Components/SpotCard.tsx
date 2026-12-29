import React from 'react';
import { Link } from '@inertiajs/react';

export interface CulinarySpot {
    id: number;
    name: string;
    description?: string;
    imageUrl: string | null;
    galleryUrls?: string[];
    imageAlt: string;
    rating: number;
    location: string;
    tags: string[];
    priceLevel: string;
    rawPrice?: number;
    menuCount?: number;
    whatsapp?: string;
    isVerified?: boolean;
    distanceLabel?: string;
}

export function getCategoryFallbackImage(categoryOrTags?: string, spotName?: string): string {
    const text = `${categoryOrTags || ''} ${spotName || ''}`.toLowerCase();
    if (text.includes('soto') || text.includes('sop') || text.includes('rawon') || text.includes('berkuah') || text.includes('grombyang') || text.includes('tangkar') || text.includes('tengkleng')) {
        return '/images/food/soto.webp';
    }
    if (text.includes('sate') || text.includes('bakaran') || text.includes('maranggi') || text.includes('klatak') || text.includes('kambing')) {
        return '/images/food/sate.webp';
    }
    if (text.includes('mie') || text.includes('bakmi') || text.includes('kocok') || text.includes('ongklok') || text.includes('kopyok') || text.includes('bihun')) {
        return '/images/food/mie.webp';
    }
    if (text.includes('bakso') || text.includes('baso')) {
        return '/images/food/bakso.webp';
    }
    if (text.includes('bebek') || text.includes('entog') || text.includes('mentok')) {
        return '/images/food/bebek.webp';
    }
    if (text.includes('ayam') || text.includes('lodho') || text.includes('bekakak')) {
        return '/images/food/ayam.webp';
    }
    if (text.includes('ikan') || text.includes('seafood') || text.includes('udang') || text.includes('kepiting') || text.includes('laut') || text.includes('bandeng') || text.includes('gurame') || text.includes('mangut')) {
        return '/images/food/ikan.webp';
    }
    if (text.includes('pecel') || text.includes('rujak') || text.includes('gado') || text.includes('lontong') || text.includes('tahu gimbal') || text.includes('kupat') || text.includes('asinan')) {
        return '/images/food/pecel.webp';
    }
    if (text.includes('jajan') || text.includes('lumpia') || text.includes('kue') || text.includes('roti') || text.includes('serabi') || text.includes('oleh') || text.includes('gethuk') || text.includes('jenang') || text.includes('mochi')) {
        return '/images/food/jajan.webp';
    }
    if (text.includes('wedang') || text.includes('minum') || text.includes('kopi') || text.includes('dawet') || text.includes('es ') || text.includes('ronde')) {
        return '/images/food/wedang.webp';
    }
    if (text.includes('daging') || text.includes('empal') || text.includes('gabus') || text.includes('babat')) {
        return '/images/food/daging.webp';
    }
    if (text.includes('kolonial') || text.includes('oen') || text.includes('bistik')) {
        return '/images/food/kolonial.webp';
    }
    return '/images/food/nasi.webp';
}

interface SpotCardProps {
    spot: CulinarySpot;
    isFavorite?: boolean;
    onToggleFavorite?: (e: React.MouseEvent, id: number) => void;
    eager?: boolean;
}

/**
 * Compact Editorial Culinary Card inspired by La Liste:
 * Inner-framed rounded photo, warm peach rating pill, zero multi-row chip/story bloat,
 * and crisp 3-line typography for effortless scanning.
 */
function SpotCardComponent({ spot, isFavorite = false, onToggleFavorite, eager = false }: SpotCardProps) {
    const defaultFallback = getCategoryFallbackImage(spot.tags?.join(' '), spot.name);
    const activeImage =
        spot.imageUrl ||
        (spot.galleryUrls && spot.galleryUrls.length > 0 && spot.galleryUrls[0]) ||
        defaultFallback;

    const primaryCategory = spot.tags?.[0] || 'Kuliner Jawa';
    const formattedPrice = spot.rawPrice
        ? `Rp ${Number(spot.rawPrice).toLocaleString('id-ID')}`
        : spot.priceLevel;

    return (
        <Link
            href={`/spot/${spot.id}`}
            className="spot-card-cv group relative block h-full rounded-3xl bg-surface p-2 border border-ink-300/75 shadow-xs md:shadow-[0_1px_2px_rgba(38,25,17,0.04),0_14px_34px_-16px_rgba(90,50,20,0.16)] md:hover:-translate-y-1 hover:border-primary/40 md:hover:shadow-[0_18px_38px_-14px_rgba(90,50,20,0.24)] active:scale-[0.99] transition-transform duration-200 outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
        >
            {/* Image Frame */}
            <div className="relative aspect-[4/3] w-full overflow-hidden rounded-2xl bg-ink-100">
                <img
                    alt={spot.imageAlt}
                    src={activeImage}
                    loading={eager ? 'eager' : 'lazy'}
                    fetchPriority={eager ? 'high' : 'auto'}
                    decoding="async"
                    className="absolute inset-0 w-full h-full object-cover md:transition-transform md:duration-500 md:ease-out md:group-hover:scale-[1.04]"
                    onError={(e) => {
                        e.currentTarget.onerror = null;
                        e.currentTarget.src = defaultFallback;
                    }}
                />

                {/* Top-Left Curated Badge (Only if Promoted / Pilihan Jawa) */}
                {spot.isVerified && (
                    <span className="md:badge-shine absolute top-2 left-2 px-2.5 py-1 rounded-full bg-ink-900/92 text-amber-200 text-[10px] font-extrabold tracking-wide shadow-sm">
                        ★ Pilihan Jawa
                    </span>
                )}

                {/* Bottom-Left Distance Pill (when GPS active in Recommendations) */}
                {spot.distanceLabel && (
                    <span className="absolute bottom-2 left-2 inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full bg-ink-900/85 text-white text-[10px] font-bold tabular-nums">
                        <span className="material-symbols-outlined text-[11px] text-amber-300">near_me</span>
                        <span>{spot.distanceLabel}</span>
                    </span>
                )}

                {/* Top-Right La Liste Style Peach Score Pill */}
                <span
                    className="absolute top-2 right-2 inline-flex h-7 items-center gap-1 rounded-full px-2.5 text-xs font-extrabold tabular-nums shadow-sm"
                    style={{
                        backgroundColor: 'var(--color-pastel-peach)',
                        color: 'var(--color-pastel-peach-ink)',
                    }}
                >
                    <span className="material-symbols-outlined text-[13px] text-primary fill-icon">star</span>
                    <span>{spot.rating > 0 ? spot.rating.toFixed(1) : '4.8'}</span>
                </span>

                {/* Bottom-Right Subtle Favorite Button */}
                {onToggleFavorite && (
                    <button
                        type="button"
                        onClick={(e) => onToggleFavorite(e, spot.id)}
                        aria-label={isFavorite ? 'Hapus dari favorit' : 'Simpan ke favorit'}
                        className="absolute bottom-2 right-2 w-8 h-8 rounded-full bg-surface/92 hover:bg-surface flex items-center justify-center shadow-md transition-transform hover:scale-110 active:scale-90 cursor-pointer"
                    >
                        <span
                            className={`material-symbols-outlined text-[16px] leading-none ${
                                isFavorite ? 'text-primary fill-icon' : 'text-ink-500'
                            }`}
                        >
                            favorite
                        </span>
                    </button>
                )}
            </div>

            {/* Compact 3-Line Editorial Body */}
            <div className="px-2 pt-3 pb-1.5 flex flex-col justify-between">
                <div>
                    <h3 className="font-display font-bold text-[15px] leading-snug tracking-tight text-ink-900 group-hover:text-primary transition-colors line-clamp-1">
                        {spot.name}
                    </h3>
                    <p className="mt-0.5 text-xs text-ink-500 font-medium truncate">
                        <span className="text-ink-700 font-semibold">{primaryCategory}</span>
                        <span className="mx-1.5 opacity-50">·</span>
                        <span>{spot.location}</span>
                    </p>
                </div>

                <div className="mt-2.5 pt-2 border-t border-ink-200/70 flex items-center justify-between gap-2">
                    <div className="flex items-baseline gap-1.5 min-w-0">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-ink-400">Mulai</span>
                        <span className="font-display font-extrabold text-[13.5px] text-primary tabular-nums truncate">
                            {formattedPrice}
                        </span>
                    </div>
                    <span className="inline-flex items-center gap-0.5 text-[11px] font-bold text-ink-600 group-hover:text-primary transition-colors shrink-0">
                        <span>Detail</span>
                        <span className="material-symbols-outlined text-[14px] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
                            north_east
                        </span>
                    </span>
                </div>
            </div>
        </Link>
    );
}

const SpotCard = React.memo(SpotCardComponent);
export default SpotCard;
