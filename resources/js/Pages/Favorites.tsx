import React, { useMemo, useState } from 'react';
import { Head, Link, usePage, router } from '@inertiajs/react';
import AppLayout from '@/Layouts/AppLayout';
import SpotCard, { getCategoryFallbackImage } from '@/Components/SpotCard';

interface FavoriteSpot {
    id: number;
    name: string;
    description: string;
    address?: string;
    price: number;
    latitude: string;
    longitude: string;
    category?: { name: string };
    average_rating: number;
    review_count: number;
    media?: { id: number; original_url: string }[];
    gallery_urls?: string[];
    is_promoted?: boolean;
    folder_name?: string | null;
}

const CURATED_SPOTS = /(Lekker Paimo|Lumpia Gang Lombok|Mie Kopyok Pak Dhuwur|Nasi Gandul Pak Memet|Soto Bangkong|Toko Oen Semarang)/i;
const PRESET_FOLDERS = ['Rute Mudik', 'Kuliner Bareng Pacar', 'Makan Siang Kantor', 'Wishlist Akhir Pekan'];

function resolveSpotImageUrl(name: string, media?: { original_url: string }[], galleryUrls?: string[], categoryOrTags?: string): string {
    if (media && media.length > 0 && media[0].original_url) return media[0].original_url;
    if (galleryUrls && galleryUrls.length > 0 && galleryUrls[0]) return galleryUrls[0];
    if (CURATED_SPOTS.test(name)) {
        const folderName = name.toUpperCase().replace(/\s+/g, '_');
        return `/images/merchants/${folderName}/unnamed.webp`;
    }
    return getCategoryFallbackImage(categoryOrTags, name);
}

export default function Favorites({
    favorites = [],
    suggestions = [],
    canManageFolders = false,
}: {
    favorites: FavoriteSpot[];
    suggestions?: FavoriteSpot[];
    canManageFolders?: boolean;
}) {
    const { auth, flash } = usePage<any>().props;
    const [activeFolder, setActiveFolder] = useState<string>('ALL');
    const [editingSpotId, setEditingSpotId] = useState<number | null>(null);
    const [customFolderInput, setCustomFolderInput] = useState<string>('');
    const [copiedFolderShare, setCopiedFolderShare] = useState<boolean>(false);

    const folders = useMemo(() => {
        const set = new Set<string>();
        favorites.forEach((f) => {
            if (f.folder_name && f.folder_name.trim() !== '') {
                set.add(f.folder_name.trim());
            }
        });
        return Array.from(set).sort();
    }, [favorites]);

    const visibleFavorites = useMemo(() => {
        if (!canManageFolders || activeFolder === 'ALL') return favorites;
        if (activeFolder === 'UMUM') {
            return favorites.filter((f) => !f.folder_name || f.folder_name.trim() === '');
        }
        return favorites.filter((f) => (f.folder_name || '').trim() === activeFolder);
    }, [favorites, activeFolder, canManageFolders]);

    const toggleFavorite = (e: React.MouseEvent, id: number) => {
        e.preventDefault();
        e.stopPropagation();
        router.post(`/favorites/${id}`, {}, { preserveScroll: true });
    };

    const assignFolder = (spotId: number, folderName: string | null) => {
        router.put(
            `/favorites/${spotId}/folder`,
            { folder_name: folderName },
            {
                preserveScroll: true,
                onSuccess: () => {
                    setEditingSpotId(null);
                    setCustomFolderInput('');
                },
            }
        );
    };

    const handleShareFolder = () => {
        if (visibleFavorites.length === 0) return;
        const folderLabel =
            activeFolder === 'ALL' ? 'Semua Koleksi Favorit' : activeFolder === 'UMUM' ? 'Favorit Umum' : `Folder "${activeFolder}"`;
        const lines = visibleFavorites.map(
            (s, idx) =>
                `${idx + 1}. ${s.name} — ${s.address || 'Pulau Jawa'} (Mulai Rp ${Math.round(Number(s.price) / 1000)}rb)`
        );
        const text = `📍 Rekomendasi Kuliner JAVAFood (${folderLabel}):\n\n${lines.join('\n')}\n\nCek selengkapnya di JAVAFood!`;
        navigator.clipboard?.writeText(text);
        setCopiedFolderShare(true);
        setTimeout(() => setCopiedFolderShare(false), 2500);
    };

    return (
        <>
            <Head title="Favorites & Koleksi Kuliner" />

            <div className="flex-1 flex flex-col w-full max-w-6xl mx-auto px-4 pt-4 pb-20">
                <div className="mb-6 mt-2 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                        <Link
                            href="/"
                            className="w-10 h-10 rounded-full border border-ink-300 flex items-center justify-center hover:bg-ink-100 text-ink-700 hover:text-ink-900 transition-colors shadow-sm"
                            aria-label="Kembali ke Beranda"
                            title="Kembali ke Beranda"
                        >
                            <span className="material-symbols-outlined text-[20px]">arrow_back</span>
                        </Link>
                        <div>
                            <h2 className="font-display text-2xl font-bold text-ink-900 tracking-tight">
                                Favorit &amp; Koleksi
                            </h2>
                            <p className="text-sm text-ink-500 font-medium">
                                {canManageFolders
                                    ? 'Kelompokkan tempat makan ke folder pribadi dan bagikan ke teman.'
                                    : 'Tempat yang sudah kamu simpan.'}
                            </p>
                        </div>
                    </div>

                    {canManageFolders && visibleFavorites.length > 0 && (
                        <button
                            type="button"
                            onClick={handleShareFolder}
                            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-ink-900 hover:bg-primary text-white text-xs font-extrabold transition-colors shadow-xs cursor-pointer shrink-0"
                        >
                            <span className="material-symbols-outlined text-[16px]">share</span>
                            <span>{copiedFolderShare ? 'Tersalin ke Clipboard ✓' : 'Salin Daftar WA'}</span>
                        </button>
                    )}
                </div>

                {flash?.success && (
                    <div className="mb-5 p-3.5 rounded-2xl bg-emerald-50 border border-emerald-300 text-emerald-900 text-xs font-bold flex items-center gap-2">
                        <span className="material-symbols-outlined text-emerald-600 text-lg">check_circle</span>
                        <span>{flash.success}</span>
                    </div>
                )}

                {!auth?.user ? (
                    <div className="flex-1 flex flex-col items-center justify-center min-h-[50vh] py-20">
                        <div className="w-[74px] h-[74px] rounded-full flex items-center justify-center mb-4 bg-chip">
                            <span className="material-symbols-outlined text-primary" style={{ fontSize: '34px' }}>lock</span>
                        </div>
                        <p className="text-ink-500 text-center max-w-sm mb-6 leading-relaxed text-[12.5px]">
                            Akses daftar favorit eksklusif Anda dengan masuk ke akun terlebih dahulu.
                        </p>
                        <Link href="/login" className="px-6 py-2.5 rounded-full font-bold text-sm text-white bg-primary hover:bg-primary/90 transition-colors">
                            Masuk Sekarang
                        </Link>
                    </div>
                ) : favorites.length === 0 ? (
                    <div className="flex-1 flex flex-col items-center justify-center min-h-[50vh] py-10">
                        <div className="w-[74px] h-[74px] rounded-full flex items-center justify-center mb-4 bg-chip">
                            <span className="material-symbols-outlined text-primary" style={{ fontSize: '34px' }}>favorite_border</span>
                        </div>
                        <h3 className="font-display text-[17px] font-bold text-ink-900 mb-2">Belum ada favorit tersimpan</h3>
                        <p className="text-ink-500 text-center text-[12.5px] max-w-xs mb-4 leading-relaxed">
                            Ketuk ikon hati di kartu tempat atau halaman detail buat nyimpen kuliner favoritmu di sini — biar gampang balik lagi lain kali.
                        </p>
                        <Link href="/jelajah" className="w-full max-w-xs px-6 py-2.5 rounded-full font-bold text-sm text-white bg-primary hover:bg-primary/90 transition-colors inline-flex items-center justify-center gap-2">
                            <span className="material-symbols-outlined text-lg">explore</span>
                            Jelajahi Kuliner
                        </Link>

                        {suggestions.length > 0 && (
                            <div className="w-full max-w-xs mt-4 rounded-[18px] border border-dashed border-ink-300 p-4">
                                <p className="text-[12.5px] font-bold text-ink-500 mb-2">SARAN UNTUK KAMU</p>
                                {suggestions.map((spot) => (
                                    <Link
                                        key={spot.id}
                                        href={`/spot/${spot.id}`}
                                        className="flex items-center gap-3 py-2.5 border-t border-ink-300 first:border-t-0"
                                    >
                                        <div className="w-[38px] h-[38px] rounded-[11px] bg-chip text-primary flex items-center justify-center shrink-0">
                                            <span className="material-symbols-outlined text-[19px]">restaurant</span>
                                        </div>
                                        <div className="text-left">
                                            <b className="block text-sm font-bold text-ink-900">{spot.name}</b>
                                            <small className="text-xs text-ink-500">
                                                ★{spot.average_rating.toFixed(1)} · {spot.category?.name || 'Local'} · Rp {Math.round(Number(spot.price) / 1000)}rb
                                            </small>
                                        </div>
                                    </Link>
                                ))}
                            </div>
                        )}
                    </div>
                ) : (
                    <div className="space-y-6">
                        {/* Folder Switcher for Paid Members & Admin / Teaser for Free Users */}
                        {canManageFolders ? (
                            <div className="flex flex-wrap items-center gap-2 p-3 rounded-2xl bg-surface border border-ink-300">
                                <span className="text-xs font-extrabold uppercase tracking-wider text-ink-500 px-2">
                                    Folder:
                                </span>
                                <button
                                    type="button"
                                    onClick={() => setActiveFolder('ALL')}
                                    className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-colors cursor-pointer ${
                                        activeFolder === 'ALL'
                                            ? 'bg-primary text-white'
                                            : 'bg-background-light text-ink-700 hover:bg-ink-200'
                                    }`}
                                >
                                    Semua ({favorites.length})
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setActiveFolder('UMUM')}
                                    className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-colors cursor-pointer ${
                                        activeFolder === 'UMUM'
                                            ? 'bg-primary text-white'
                                            : 'bg-background-light text-ink-700 hover:bg-ink-200'
                                    }`}
                                >
                                    Umum ({favorites.filter((f) => !f.folder_name).length})
                                </button>
                                {folders.map((folder) => (
                                    <button
                                        key={folder}
                                        type="button"
                                        onClick={() => setActiveFolder(folder)}
                                        className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-colors cursor-pointer ${
                                            activeFolder === folder
                                                ? 'bg-ink-900 text-white'
                                                : 'bg-background-light text-ink-700 hover:bg-ink-200'
                                        }`}
                                    >
                                        📁 {folder} ({favorites.filter((f) => f.folder_name === folder).length})
                                    </button>
                                ))}
                            </div>
                        ) : (
                            <div className="p-4 rounded-2xl bg-amber-50 border border-amber-300 flex flex-wrap items-center justify-between gap-3">
                                <div className="flex items-center gap-2.5 text-xs text-amber-950">
                                    <span className="material-symbols-outlined text-amber-700 text-lg">folder_special</span>
                                    <span>
                                        Mau mengelompokkan favorit ke folder seperti <strong>Kuliner Bareng Pacar</strong> atau <strong>Rute Mudik</strong> &amp; share ke WhatsApp?
                                    </span>
                                </div>
                                <Link
                                    href="/membership"
                                    className="px-4 py-2 rounded-full bg-primary text-white text-xs font-extrabold shrink-0"
                                >
                                    Buka Fitur (Rp 12rb/bln)
                                </Link>
                            </div>
                        )}

                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                            {visibleFavorites.map((spot) => {
                                const mappedSpot = {
                                    id: spot.id,
                                    name: spot.name,
                                    description: spot.description,
                                    imageUrl: resolveSpotImageUrl(spot.name, spot.media, spot.gallery_urls, spot.category?.name),
                                    galleryUrls: spot.gallery_urls || [],
                                    imageAlt: spot.name,
                                    rating: spot.average_rating || 0,
                                    location: spot.address || 'Pulau Jawa',
                                    tags: [spot.category?.name || 'Local'],
                                    priceLevel: `Rp ${Math.round(Number(spot.price) / 1000)}rb`,
                                    isVerified: spot.is_promoted,
                                };

                                return (
                                    <div key={mappedSpot.id} className="flex flex-col gap-2">
                                        <SpotCard
                                            spot={mappedSpot}
                                            isFavorite={true}
                                            onToggleFavorite={toggleFavorite}
                                        />

                                        {canManageFolders && (
                                            <div className="px-3 py-2 rounded-2xl bg-surface border border-ink-200 text-xs">
                                                {editingSpotId === spot.id ? (
                                                    <div className="space-y-2">
                                                        <div className="flex flex-wrap gap-1">
                                                            {PRESET_FOLDERS.map((preset) => (
                                                                <button
                                                                    key={preset}
                                                                    type="button"
                                                                    onClick={() => assignFolder(spot.id, preset)}
                                                                    className="px-2.5 py-1 rounded-full bg-background-light hover:bg-primary hover:text-white border border-ink-300 text-[11px] font-bold transition-colors cursor-pointer"
                                                                >
                                                                    {preset}
                                                                </button>
                                                            ))}
                                                            {spot.folder_name && (
                                                                <button
                                                                    type="button"
                                                                    onClick={() => assignFolder(spot.id, null)}
                                                                    className="px-2.5 py-1 rounded-full bg-red-50 text-red-700 border border-red-200 text-[11px] font-bold cursor-pointer"
                                                                >
                                                                    Hapus Folder
                                                                </button>
                                                            )}
                                                        </div>
                                                        <form
                                                            onSubmit={(e) => {
                                                                e.preventDefault();
                                                                assignFolder(spot.id, customFolderInput);
                                                            }}
                                                            className="flex gap-1.5"
                                                        >
                                                            <input
                                                                type="text"
                                                                value={customFolderInput}
                                                                onChange={(e) => setCustomFolderInput(e.target.value)}
                                                                placeholder="Nama folder baru..."
                                                                maxLength={60}
                                                                className="flex-1 px-3 py-1.5 rounded-xl border border-ink-300 bg-background-light text-xs outline-none focus:border-primary"
                                                            />
                                                            <button
                                                                type="submit"
                                                                className="px-3 py-1.5 rounded-xl bg-primary text-white text-[11px] font-bold cursor-pointer"
                                                            >
                                                                Simpan
                                                            </button>
                                                            <button
                                                                type="button"
                                                                onClick={() => setEditingSpotId(null)}
                                                                className="px-2.5 py-1.5 rounded-xl border border-ink-300 text-ink-600 text-[11px] font-bold cursor-pointer"
                                                            >
                                                                Batal
                                                            </button>
                                                        </form>
                                                    </div>
                                                ) : (
                                                    <div className="flex items-center justify-between gap-2">
                                                        <span className="text-ink-600 font-semibold truncate">
                                                            📁 {spot.folder_name || 'Umum'}
                                                        </span>
                                                        <button
                                                            type="button"
                                                            onClick={() => {
                                                                setEditingSpotId(spot.id);
                                                                setCustomFolderInput(spot.folder_name || '');
                                                            }}
                                                            className="text-primary font-extrabold hover:underline shrink-0 cursor-pointer"
                                                        >
                                                            Atur Folder
                                                        </button>
                                                    </div>
                                                )}
                                            </div>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                )}
            </div>
        </>
    );
}

Favorites.layout = (page: React.ReactNode) => <AppLayout activeTab="favorites" showFooter={false}>{page}</AppLayout>;
