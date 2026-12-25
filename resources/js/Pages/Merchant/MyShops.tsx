import React from 'react';
import { Head, Link, usePage } from '@inertiajs/react';
import MerchantLayout from '@/Layouts/MerchantLayout';

interface ShopEntry {
    id: number;
    name: string;
    description: string;
    price: number;
    status?: string;
    image_url?: string | null;
    menu_items?: any[] | null;
    is_promoted: boolean;
    average_rating: number;
    review_count: number;
    category?: { id: number; name: string };
    created_at: string;
}

export default function MyShops() {
    const { shops } = usePage<{ shops: ShopEntry[] }>().props;

    return (
        <>
            <Head title="Toko Saya" />
            <div className="max-w-6xl mx-auto px-4 md:px-8 py-8">
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
                    <div>
                        <h1 className="font-display text-3xl font-bold tracking-tight text-ink-900">Toko Saya</h1>
                        <p className="text-ink-500 mt-1">Kelola semua toko yang terdaftar di akun Anda</p>
                    </div>
                    <Link
                        href="/merchant/shop/create"
                        className="inline-flex items-center gap-2 px-5 py-3 bg-primary text-white text-sm font-bold rounded-xl hover:bg-primary/90 transition-all shadow-md shadow-primary/20"
                    >
                        <span className="material-symbols-outlined text-lg">add_business</span>
                        Daftarkan Toko Baru
                    </Link>
                </div>

                {shops.length === 0 ? (
                    <div className="bg-surface rounded-2xl border border-ink-300 shadow-sm p-16 text-center">
                        <div className="h-20 w-20 bg-chip rounded-full flex items-center justify-center mx-auto mb-4">
                            <span className="material-symbols-outlined text-4xl text-primary">storefront</span>
                        </div>
                        <h3 className="font-display text-xl font-bold text-ink-900 mb-2">Belum Ada Toko</h3>
                        <p className="text-ink-500 text-sm mb-6 max-w-md mx-auto">
                            Anda belum memiliki toko yang terdaftar. Daftarkan toko pertama Anda dan mulai terima ulasan dari pengunjung!
                        </p>
                        <Link
                            href="/merchant/shop/create"
                            className="inline-flex items-center gap-2 px-6 py-3 bg-primary text-white text-sm font-bold rounded-xl hover:bg-primary/90 transition-all shadow-md shadow-primary/20"
                        >
                            <span className="material-symbols-outlined text-lg">add</span>
                            Daftarkan Toko Pertama
                        </Link>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                        {shops.map((shop) => (
                            <div
                                key={shop.id}
                                className="bg-surface rounded-2xl border border-ink-300 shadow-sm hover:shadow-lg transition-all duration-300 overflow-hidden group"
                            >
                                {/* Shop Image */}
                                <div className="h-40 bg-chip relative overflow-hidden">
                                    {shop.image_url ? (
                                        <img 
                                            src={shop.image_url} 
                                            alt={shop.name} 
                                            className="w-full h-full object-cover" 
                                            onError={(e) => {
                                                e.currentTarget.onerror = null;
                                                e.currentTarget.src = '/images/food/nasi.webp';
                                            }}
                                        />
                                    ) : (
                                        <img 
                                            src="/images/food/nasi.webp" 
                                            alt={shop.name} 
                                            className="w-full h-full object-cover" 
                                        />
                                    )}
                                    {/* Status Badges */}
                                    <div className="absolute top-3 left-3 flex flex-wrap gap-2">
                                        {shop.is_promoted && shop.status === 'approved' && (
                                            <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-[11px] font-bold bg-secondary text-white shadow-sm">
                                                <span className="material-symbols-outlined text-[12px]">star</span>
                                                Dipromosikan
                                            </span>
                                        )}
                                        {shop.status === 'pending' ? (
                                            <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-[11px] font-bold bg-amber-100 text-amber-900 shadow-sm">
                                                <span className="material-symbols-outlined text-[12px]">hourglass_top</span>
                                                Menunggu Verifikasi Admin
                                            </span>
                                        ) : shop.status === 'rejected' ? (
                                            <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-[11px] font-bold bg-red-600 text-white shadow-sm">
                                                <span className="material-symbols-outlined text-[12px]">cancel</span>
                                                Ditolak Admin
                                            </span>
                                        ) : shop.status === 'closed' ? (
                                            <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-[11px] font-bold bg-ink-800 text-white shadow-sm">
                                                <span className="material-symbols-outlined text-[12px]">block</span>
                                                Tutup
                                            </span>
                                        ) : (
                                            <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-[11px] font-bold bg-surface text-secondary-700 shadow-sm">
                                                <span className="material-symbols-outlined text-[12px]">check_circle</span>
                                                Tayang Publik
                                            </span>
                                        )}
                                    </div>
                                </div>

                                <div className="p-5">
                                    <h3 className="font-display text-lg font-bold text-ink-900 mb-1 group-hover:text-primary transition-colors">{shop.name}</h3>
                                    <p className="text-sm text-ink-500 line-clamp-2 mb-4">{shop.description}</p>

                                    {/* Stats */}
                                    <div className="flex items-center gap-4 mb-4">
                                        <div className="flex items-center gap-1">
                                            <span className="material-symbols-outlined text-primary text-[16px]">star</span>
                                            <span className="text-sm font-bold text-ink-900">{shop.average_rating > 0 ? shop.average_rating.toFixed(1) : '-'}</span>
                                        </div>
                                        <div className="flex items-center gap-1">
                                            <span className="material-symbols-outlined text-ink-400 text-[16px]">rate_review</span>
                                            <span className="text-sm font-medium text-ink-600">{shop.review_count} ulasan</span>
                                        </div>
                                        <div className="flex items-center gap-1">
                                            <span className="material-symbols-outlined text-secondary text-[16px]">sell</span>
                                            <span className="text-sm font-medium text-ink-600">Rp {Number(shop.price).toLocaleString('id-ID')}</span>
                                        </div>
                                    </div>

                                    {shop.category && (
                                        <span className="inline-block text-[11px] font-bold text-chip-ink bg-chip px-3 py-1 rounded-full mb-4">
                                            {shop.category.name}
                                        </span>
                                    )}

                                    {/* Actions */}
                                    <div className="flex items-center gap-2 pt-4 border-t border-ink-300">
                                        {shop.status === 'rejected' ? (
                                            <Link
                                                href={`/merchant/shop/${shop.id}/edit`}
                                                className="flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs font-bold text-white bg-primary hover:bg-primary/90 transition-colors"
                                            >
                                                <span className="material-symbols-outlined text-[16px]">edit</span>
                                                Perbaiki &amp; Ajukan Ulang
                                            </Link>
                                        ) : (
                                            <>
                                                <Link
                                                    href={`/spot/${shop.id}`}
                                                    className="flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs font-bold text-ink-600 bg-ink-100 hover:bg-ink-200 transition-colors"
                                                >
                                                    <span className="material-symbols-outlined text-[16px]">visibility</span>
                                                    Lihat
                                                </Link>
                                                <Link
                                                    href={`/merchant/shop/${shop.id}/edit`}
                                                    className="flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs font-bold text-secondary-700 bg-secondary/10 hover:bg-secondary/20 transition-colors"
                                                >
                                                    <span className="material-symbols-outlined text-[16px]">edit</span>
                                                    Menu &amp; SEO
                                                </Link>
                                                {shop.status === 'approved' && (
                                                    <Link
                                                        href="/merchant/promotion"
                                                        className="flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs font-bold text-primary bg-primary/10 hover:bg-primary/20 transition-colors"
                                                    >
                                                        <span className="material-symbols-outlined text-[16px]">campaign</span>
                                                        Promosi
                                                    </Link>
                                                )}
                                            </>
                                        )}
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </>
    );
}

MyShops.layout = (page: React.ReactNode) => (
    <MerchantLayout activeNav="shops" pollOnly={['auth', 'shops']}>
        {page}
    </MerchantLayout>
);
