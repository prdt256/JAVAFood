import React, { useMemo, useRef, useState } from 'react';
import { Head, Link, router, useForm, usePage } from '@inertiajs/react';
import MerchantLayout from '@/Layouts/MerchantLayout';
import LocationPickerMap from '@/Components/LocationPickerMap';
import { formatRibuan, isRegionTag, matchRegionTag, parseRibuan, splitTagsByRegion } from '@/utils/tagHelpers';

interface Category {
    id: number;
    name: string;
}

interface Tag {
    id: number;
    name: string;
    slug: string;
}

interface MenuItemForm {
    name: string;
    price: string;
    original_price: string;
    badge: string;
    desc: string;
}

const steps = [
    { id: 1, title: 'Info & SEO', icon: 'info' },
    { id: 2, title: 'Lokasi & Peta', icon: 'location_on' },
    { id: 3, title: 'Menu, Harga & Tag', icon: 'restaurant_menu' },
    { id: 4, title: 'Review', icon: 'check_circle' },
];

export default function RegisterShop() {
    const { categories = [], tags = [], shop } = usePage<{ categories: Category[]; tags: Tag[]; shop?: any }>().props;
    const { regionTags, attributeTags } = useMemo(() => splitTagsByRegion(tags), [tags]);

    const initialRegionTag = (shop?.tags || []).find((t: Tag) => isRegionTag(t));
    const initialAttrTagIds: number[] = (shop?.tags || [])
        .filter((t: Tag) => !isRegionTag(t))
        .map((t: Tag) => t.id);

    const [step, setStep] = useState(1);
    const [selectedRegionTagId, setSelectedRegionTagId] = useState<string>(
        initialRegionTag ? String(initialRegionTag.id) : ''
    );
    const [selectedAttrTagIds, setSelectedAttrTagIds] = useState<number[]>(initialAttrTagIds);
    const [previewImage, setPreviewImage] = useState<string | null>(shop?.image_url || null);
    const [addressEditedManually, setAddressEditedManually] = useState<boolean>(Boolean(shop?.address));
    const [suggestedMapAddress, setSuggestedMapAddress] = useState<string>('');
    const fileInputRef = useRef<HTMLInputElement>(null);

    const defaultMenus: MenuItemForm[] =
        Array.isArray(shop?.menu_items) && shop.menu_items.length > 0
            ? shop.menu_items.map((m: any) => ({
                  name: m?.name || '',
                  price: m?.price !== undefined && m?.price !== null ? String(Math.round(Number(m.price))) : '',
                  original_price:
                      m?.original_price !== undefined && m?.original_price !== null && Number(m.original_price) > 0
                          ? String(Math.round(Number(m.original_price)))
                          : '',
                  badge: m?.badge || '',
                  desc: m?.desc || '',
              }))
            : [{ name: '', price: '', original_price: '', badge: '', desc: '' }];

    const { data, setData, post, processing, errors } = useForm({
        name: shop?.name || '',
        description: shop?.description || '',
        category_id: shop?.category_id?.toString() || '',
        latitude: shop?.latitude?.toString() || '',
        longitude: shop?.longitude?.toString() || '',
        price: shop?.price ? String(Math.round(Number(shop.price))) : '',
        address: shop?.address || '',
        operating_hours: shop?.opening_hours || shop?.operating_hours || '',
        phone: shop?.contact_phone || shop?.phone || '',
        instagram: shop?.social_links?.instagram || '',
        telegram: shop?.social_links?.telegram || '',
        x_twitter: shop?.social_links?.threads || shop?.social_links?.x_twitter || '',
        menu_items: defaultMenus,
        photo: null as File | null,
        tags: (shop?.tags?.map((t: Tag) => t.id) || []) as number[],
    });

    const syncAllTags = (regionIdStr: string, attrIds: number[]) => {
        const merged = regionIdStr ? [Number(regionIdStr), ...attrIds] : [...attrIds];
        setData('tags', merged);
    };

    const handleRegionChange = (regionIdStr: string) => {
        setSelectedRegionTagId(regionIdStr);
        syncAllTags(regionIdStr, selectedAttrTagIds);
    };

    const handleTagToggle = (tagId: number) => {
        const updated = selectedAttrTagIds.includes(tagId)
            ? selectedAttrTagIds.filter((id) => id !== tagId)
            : [...selectedAttrTagIds, tagId];
        setSelectedAttrTagIds(updated);
        syncAllTags(selectedRegionTagId, updated);
    };

    const updateMenuItem = (idx: number, field: keyof MenuItemForm, value: string) => {
        const updated = [...data.menu_items];
        updated[idx] = { ...updated[idx], [field]: value };
        setData('menu_items', updated);
    };

    const addMenuItem = () => {
        setData('menu_items', [
            ...data.menu_items,
            { name: '', price: '', original_price: '', badge: '', desc: '' },
        ]);
    };

    const removeMenuItem = (idx: number) => {
        setData(
            'menu_items',
            data.menu_items.filter((_, i) => i !== idx)
        );
    };

    const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            setData('photo', file);
            const reader = new FileReader();
            reader.onload = () => setPreviewImage(reader.result as string);
            reader.readAsDataURL(file);
        }
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (shop) {
            router.post(
                `/merchant/shop/${shop.id}`,
                { ...(data as any), _method: 'put' },
                { forceFormData: true }
            );
        } else {
            post('/merchant/shop', { forceFormData: true });
        }
    };

    const canProceed = () => {
        switch (step) {
            case 1:
                return data.name.trim() !== '' && data.description.trim() !== '' && data.category_id !== '';
            case 2:
                return data.latitude.trim() !== '' && data.longitude.trim() !== '';
            case 3:
                return data.price.trim() !== '';
            default:
                return true;
        }
    };

    const selectedRegionName = regionTags.find((r) => String(r.id) === selectedRegionTagId)?.name;

    const inputClass =
        'w-full px-4 py-3 rounded-xl border border-ink-300 text-sm font-medium placeholder:text-ink-400 focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all bg-surface';
    const labelClass = 'text-sm font-bold text-ink-700 mb-1.5 block';

    return (
        <>
            <Head title={shop ? `Edit Toko: ${shop.name}` : 'Daftarkan Toko Baru'} />
            <div className="max-w-4xl mx-auto px-4 md:px-8 py-8">
                {/* Header */}
                <div className="mb-8">
                    {shop && (
                        <div className="mb-3">
                            <Link
                                href="/merchant/shops"
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-ink-300 hover:border-primary text-ink-700 hover:text-primary font-bold text-xs bg-surface shadow-sm transition-all"
                            >
                                <span className="material-symbols-outlined text-[18px]">arrow_back</span>
                                <span>Kembali ke Toko Saya</span>
                            </Link>
                        </div>
                    )}
                    <h1 className="font-display text-3xl font-bold tracking-tight text-ink-900">
                        {shop ? `Edit Toko: ${shop.name}` : 'Tambah Toko Baru'}
                    </h1>
                    <p className="text-ink-500 mt-1">
                        {shop
                            ? 'Perbarui informasi, daftar menu, dan kontak media sosial toko Anda.'
                            : 'Toko yang diajukan oleh Merchant akan ditinjau Admin sebelum ditampilkan.'}
                    </p>
                </div>

                {/* Stepper */}
                <div className="flex items-center justify-between mb-10 bg-surface rounded-2xl p-4 border border-ink-300 shadow-sm">
                    {steps.map((s, idx) => (
                        <React.Fragment key={s.id}>
                            <button
                                type="button"
                                onClick={() => s.id <= step && setStep(s.id)}
                                className="flex items-center gap-3 shrink-0 cursor-pointer"
                            >
                                <div
                                    className={`h-10 w-10 rounded-xl flex items-center justify-center transition-all duration-300 ${
                                        step >= s.id
                                            ? 'bg-primary text-white shadow-md shadow-primary/20'
                                            : 'bg-ink-100 text-ink-400'
                                    }`}
                                >
                                    <span className="material-symbols-outlined text-lg">
                                        {step > s.id ? 'check' : s.icon}
                                    </span>
                                </div>
                                <span
                                    className={`hidden sm:block text-sm font-semibold transition-colors ${
                                        step >= s.id ? 'text-ink-900' : 'text-ink-400'
                                    }`}
                                >
                                    {s.title}
                                </span>
                            </button>
                            {idx < steps.length - 1 && (
                                <div
                                    className={`flex-1 h-0.5 mx-3 rounded-full transition-colors duration-300 ${
                                        step > s.id ? 'bg-primary' : 'bg-ink-200'
                                    }`}
                                />
                            )}
                        </React.Fragment>
                    ))}
                </div>

                <form onSubmit={handleSubmit}>
                    {/* Step 1: Info Dasar */}
                    {step === 1 && (
                        <div className="bg-surface rounded-2xl border border-ink-300 shadow-sm p-6 md:p-8 space-y-6">
                            <div className="flex items-center gap-3 mb-2">
                                <div className="h-10 w-10 bg-primary/10 rounded-xl flex items-center justify-center">
                                    <span className="material-symbols-outlined text-primary">info</span>
                                </div>
                                <div>
                                    <h2 className="font-display text-lg font-bold text-ink-900">Informasi Dasar</h2>
                                    <p className="text-xs text-ink-500">Nama, deskripsi, dan kategori toko Anda</p>
                                </div>
                            </div>

                            <div>
                                <label className={labelClass}>Nama Toko *</label>
                                <input
                                    type="text"
                                    value={data.name}
                                    onChange={(e) => setData('name', e.target.value)}
                                    className={inputClass}
                                    placeholder="Contoh: Warung Soto Bangkong Semarang"
                                    required
                                />
                                {errors.name && <p className="text-red-500 text-xs mt-1">{errors.name}</p>}
                            </div>

                            <div>
                                <label className={labelClass}>Deskripsi *</label>
                                <textarea
                                    value={data.description}
                                    onChange={(e) => setData('description', e.target.value)}
                                    className={`${inputClass} min-h-30 resize-none`}
                                    placeholder="Ceritakan tentang toko Anda, menu andalan, cita rasa, dan suasana tempat..."
                                    required
                                />
                                {errors.description && <p className="text-red-500 text-xs mt-1">{errors.description}</p>}
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div>
                                    <label className={labelClass}>Kategori *</label>
                                    <select
                                        value={data.category_id}
                                        onChange={(e) => setData('category_id', e.target.value)}
                                        className={inputClass}
                                        required
                                    >
                                        <option value="">-- Pilih Kategori --</option>
                                        {categories.map((cat) => (
                                            <option key={cat.id} value={cat.id}>
                                                {cat.name}
                                            </option>
                                        ))}
                                    </select>
                                    {errors.category_id && <p className="text-red-500 text-xs mt-1">{errors.category_id}</p>}
                                </div>

                                <div>
                                    <label className={labelClass}>Nomor Telepon / WhatsApp</label>
                                    <input
                                        type="text"
                                        value={data.phone}
                                        onChange={(e) => setData('phone', e.target.value)}
                                        className={inputClass}
                                        placeholder="Contoh: 6281234567890"
                                    />
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Step 2: Lokasi & Peta Interaktif */}
                    {step === 2 && (
                        <div className="bg-surface rounded-2xl border border-ink-300 shadow-sm p-6 md:p-8 space-y-6">
                            <div className="flex items-center gap-3 mb-2">
                                <div className="h-10 w-10 bg-chip rounded-xl flex items-center justify-center">
                                    <span className="material-symbols-outlined text-primary">location_on</span>
                                </div>
                                <div>
                                    <h2 className="font-display text-lg font-bold text-ink-900">Lokasi &amp; Titik Peta</h2>
                                    <p className="text-xs text-ink-500">
                                        Pilih wilayah, cari alamat di peta, atau klik langsung titik lokasi toko Anda
                                    </p>
                                </div>
                            </div>

                            <div>
                                <label className={labelClass}>Wilayah / Daerah</label>
                                <select
                                    value={selectedRegionTagId}
                                    onChange={(e) => handleRegionChange(e.target.value)}
                                    className={inputClass}
                                >
                                    <option value="">-- Pilih Wilayah / Kota --</option>
                                    {regionTags.map((region) => (
                                        <option key={region.id} value={region.id}>
                                            {region.name}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <LocationPickerMap
                                theme="light"
                                autoLocate={!shop}
                                latitude={data.latitude}
                                longitude={data.longitude}
                                initialSearch={data.address}
                                onChangeCoords={(lat, lng) => {
                                    setData((prev) => ({ ...prev, latitude: lat, longitude: lng }));
                                }}
                                onReverseGeocode={({ shortAddress, regionHints }) => {
                                    if (shortAddress) {
                                        if (!addressEditedManually) {
                                            setData((prev) => ({ ...prev, address: shortAddress }));
                                            setSuggestedMapAddress('');
                                        } else {
                                            setSuggestedMapAddress(shortAddress);
                                        }
                                    }
                                    if (regionHints.length > 0) {
                                        const matched = matchRegionTag(regionHints, regionTags);
                                        if (matched && !selectedRegionTagId) {
                                            handleRegionChange(String(matched.id));
                                        }
                                    }
                                }}
                            />

                            <div>
                                <div className="flex items-center justify-between gap-2 mb-1.5">
                                    <label className="text-sm font-bold text-ink-700">Alamat Lengkap</label>
                                    {suggestedMapAddress && suggestedMapAddress !== data.address && (
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setData('address', suggestedMapAddress);
                                                setAddressEditedManually(false);
                                                setSuggestedMapAddress('');
                                            }}
                                            className="text-[11px] font-bold text-primary hover:underline cursor-pointer"
                                        >
                                            Pakai alamat dari titik peta
                                        </button>
                                    )}
                                </div>
                                <textarea
                                    value={data.address}
                                    onChange={(e) => {
                                        setAddressEditedManually(e.target.value.trim().length > 0);
                                        setData('address', e.target.value);
                                    }}
                                    className={`${inputClass} min-h-20 resize-none`}
                                    placeholder="Otomatis terisi mengikuti titik peta / GPS — bisa Anda koreksi manual"
                                />
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div>
                                    <label className={labelClass}>Latitude *</label>
                                    <input
                                        type="text"
                                        value={data.latitude}
                                        onChange={(e) => setData('latitude', e.target.value)}
                                        className={inputClass}
                                        placeholder="Contoh: -6.993200"
                                        required
                                    />
                                    {errors.latitude && <p className="text-red-500 text-xs mt-1">{errors.latitude}</p>}
                                </div>
                                <div>
                                    <label className={labelClass}>Longitude *</label>
                                    <input
                                        type="text"
                                        value={data.longitude}
                                        onChange={(e) => setData('longitude', e.target.value)}
                                        className={inputClass}
                                        placeholder="Contoh: 110.420300"
                                        required
                                    />
                                    {errors.longitude && <p className="text-red-500 text-xs mt-1">{errors.longitude}</p>}
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Step 3: Detail */}
                    {step === 3 && (
                        <div className="bg-surface rounded-2xl border border-ink-300 shadow-sm p-6 md:p-8 space-y-6">
                            <div className="flex items-center gap-3 mb-2">
                                <div className="h-10 w-10 bg-chip rounded-xl flex items-center justify-center">
                                    <span className="material-symbols-outlined text-primary">tune</span>
                                </div>
                                <div>
                                    <h2 className="font-display text-lg font-bold text-ink-900">Detail Toko</h2>
                                    <p className="text-xs text-ink-500">Harga, jam operasional, menu, foto, dan tag kuliner</p>
                                </div>
                            </div>

                            <div>
                                <label className={labelClass}>Harga Rata-rata (Rupiah) *</label>
                                <div className="relative">
                                    <span className="absolute left-4 top-1/2 -translate-y-1/2 text-sm font-bold text-ink-400">
                                        Rp
                                    </span>
                                    <input
                                        type="text"
                                        inputMode="numeric"
                                        value={formatRibuan(data.price)}
                                        onChange={(e) => setData('price', parseRibuan(e.target.value))}
                                        className={`${inputClass} pl-12`}
                                        placeholder="25.000"
                                        required
                                    />
                                </div>
                                {errors.price && <p className="text-red-500 text-xs mt-1">{errors.price}</p>}
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div>
                                    <label className={labelClass}>Nomor WhatsApp Aktif (Format 628xxx)</label>
                                    <input
                                        type="text"
                                        value={data.phone}
                                        onChange={(e) => setData('phone', e.target.value)}
                                        className={inputClass}
                                        placeholder="Contoh: 6281234567890"
                                    />
                                </div>
                                <div>
                                    <label className={labelClass}>Jam Operasional</label>
                                    <input
                                        type="text"
                                        value={data.operating_hours}
                                        onChange={(e) => setData('operating_hours', e.target.value)}
                                        className={inputClass}
                                        placeholder="Contoh: 08:00 - 21:00 WIB"
                                    />
                                </div>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                                <div>
                                    <label className={labelClass}>Akun Instagram</label>
                                    <input
                                        type="text"
                                        value={data.instagram}
                                        onChange={(e) => setData('instagram', e.target.value)}
                                        className={inputClass}
                                        placeholder="Contoh: @warungsotobangkong"
                                    />
                                </div>
                                <div>
                                    <label className={labelClass}>Akun / Nomor Telegram</label>
                                    <input
                                        type="text"
                                        value={data.telegram}
                                        onChange={(e) => setData('telegram', e.target.value)}
                                        className={inputClass}
                                        placeholder="Contoh: +6281234567890"
                                    />
                                </div>
                                <div>
                                    <label className={labelClass}>Akun Threads</label>
                                    <input
                                        type="text"
                                        value={data.x_twitter}
                                        onChange={(e) => setData('x_twitter', e.target.value)}
                                        className={inputClass}
                                        placeholder="Contoh: @warungsotobangkong"
                                    />
                                </div>
                            </div>

                            {/* Karusel Menu & Harga Editor */}
                            <div className="p-5 rounded-2xl bg-background-light border border-ink-300 space-y-4">
                                <div className="flex items-center justify-between">
                                    <div>
                                        <span className="text-[10px] font-extrabold uppercase tracking-wider text-primary block">
                                            Daftar Menu (Opsional)
                                        </span>
                                        <h3 className="font-display font-bold text-base text-ink-900">
                                            Menu &amp; Harga ({data.menu_items.length})
                                        </h3>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={addMenuItem}
                                        className="px-3.5 py-2 rounded-xl bg-primary text-white text-xs font-bold flex items-center gap-1 hover:bg-primary/90 transition-all cursor-pointer"
                                    >
                                        <span className="material-symbols-outlined text-sm">add</span>
                                        Tambah Menu
                                    </button>
                                </div>

                                <div className="space-y-3">
                                    {data.menu_items.map((item, idx) => (
                                        <div key={idx} className="p-4 rounded-xl bg-surface border border-ink-200 space-y-3">
                                            <div className="flex items-center justify-between">
                                                <span className="text-xs font-extrabold text-primary">Slide Menu #{idx + 1}</span>
                                                {data.menu_items.length > 1 && (
                                                    <button
                                                        type="button"
                                                        onClick={() => removeMenuItem(idx)}
                                                        className="text-xs font-bold text-red-600 hover:underline cursor-pointer"
                                                    >
                                                        Hapus Menu
                                                    </button>
                                                )}
                                            </div>
                                            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                                                <div className="sm:col-span-2">
                                                    <label className="block text-[11px] font-bold text-ink-600 mb-1">Nama Menu</label>
                                                    <input
                                                        type="text"
                                                        value={item.name}
                                                        onChange={(e) => updateMenuItem(idx, 'name', e.target.value)}
                                                        placeholder="Contoh: Soto Ayam Komplit"
                                                        className="w-full px-3 py-2 rounded-lg border border-ink-300 text-xs font-semibold placeholder:text-ink-400"
                                                    />
                                                </div>
                                                <div>
                                                    <label className="block text-[11px] font-bold text-ink-600 mb-1">
                                                        Harga Jual (Rp)
                                                    </label>
                                                    <input
                                                        type="text"
                                                        inputMode="numeric"
                                                        value={formatRibuan(item.price)}
                                                        onChange={(e) =>
                                                            updateMenuItem(idx, 'price', parseRibuan(e.target.value))
                                                        }
                                                        placeholder="25.000"
                                                        className="w-full px-3 py-2 rounded-lg border border-ink-300 text-xs font-bold text-primary placeholder:text-ink-400"
                                                    />
                                                </div>
                                                <div>
                                                    <label className="block text-[11px] font-bold text-ink-600 mb-1">
                                                        Harga Coret (Rp)
                                                    </label>
                                                    <input
                                                        type="text"
                                                        inputMode="numeric"
                                                        value={formatRibuan(item.original_price)}
                                                        onChange={(e) =>
                                                            updateMenuItem(idx, 'original_price', parseRibuan(e.target.value))
                                                        }
                                                        placeholder="30.000"
                                                        className="w-full px-3 py-2 rounded-lg border border-ink-300 text-xs text-ink-500 placeholder:text-ink-400"
                                                    />
                                                </div>
                                            </div>
                                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                                <div>
                                                    <label className="block text-[11px] font-bold text-ink-600 mb-1">Label Badge</label>
                                                    <input
                                                        type="text"
                                                        value={item.badge}
                                                        onChange={(e) => updateMenuItem(idx, 'badge', e.target.value)}
                                                        placeholder="Contoh: Best Seller"
                                                        className="w-full px-3 py-2 rounded-lg border border-ink-300 text-xs font-semibold placeholder:text-ink-400"
                                                    />
                                                </div>
                                                <div className="sm:col-span-2">
                                                    <label className="block text-[11px] font-bold text-ink-600 mb-1">
                                                        Deskripsi Singkat Menu
                                                    </label>
                                                    <input
                                                        type="text"
                                                        value={item.desc}
                                                        onChange={(e) => updateMenuItem(idx, 'desc', e.target.value)}
                                                        placeholder="Contoh: Disajikan hangat dengan perkedel dan sate kerang"
                                                        className="w-full px-3 py-2 rounded-lg border border-ink-300 text-xs placeholder:text-ink-400"
                                                    />
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>

                            <div>
                                <label className={labelClass}>Foto Toko</label>
                                <div
                                    onClick={() => fileInputRef.current?.click()}
                                    className="border-2 border-dashed border-ink-300 rounded-2xl p-8 text-center cursor-pointer hover:border-primary/50 hover:bg-primary/5 transition-all"
                                >
                                    {previewImage ? (
                                        <div className="relative inline-block">
                                            <img src={previewImage} alt="Preview" className="max-h-40 rounded-xl shadow-md mx-auto" />
                                            <p className="text-xs text-ink-500 mt-3">Klik untuk ganti foto</p>
                                        </div>
                                    ) : (
                                        <>
                                            <span className="material-symbols-outlined text-4xl text-ink-300 mb-2">
                                                add_photo_alternate
                                            </span>
                                            <p className="text-sm font-bold text-ink-600">Klik untuk upload foto</p>
                                            <p className="text-xs text-ink-400 mt-1">JPG, PNG, WebP maks 5MB</p>
                                        </>
                                    )}
                                </div>
                                <input
                                    ref={fileInputRef}
                                    type="file"
                                    className="hidden"
                                    accept="image/*"
                                    onChange={handlePhotoChange}
                                />
                            </div>

                            {/* Culinary Attribute Tags (non-region only) */}
                            {attributeTags.length > 0 && (
                                <div>
                                    <label className={labelClass}>
                                        Tag Kuliner{' '}
                                        <span className="text-xs font-medium text-ink-400">
                                            (opsional — ciri khas tempat &amp; makanan)
                                        </span>
                                    </label>
                                    <div className="flex flex-wrap gap-2">
                                        {attributeTags.map((tag) => (
                                            <button
                                                key={tag.id}
                                                type="button"
                                                onClick={() => handleTagToggle(tag.id)}
                                                className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-all cursor-pointer ${
                                                    selectedAttrTagIds.includes(tag.id)
                                                        ? 'bg-primary/10 border-primary text-primary font-bold'
                                                        : 'bg-surface border-ink-300 text-ink-500 hover:border-primary/40'
                                                }`}
                                            >
                                                {tag.name}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>
                    )}

                    {/* Step 4: Review */}
                    {step === 4 && (
                        <div className="bg-surface rounded-2xl border border-ink-300 shadow-sm p-6 md:p-8">
                            <div className="flex items-center gap-3 mb-6">
                                <div className="h-10 w-10 bg-secondary/15 rounded-xl flex items-center justify-center">
                                    <span className="material-symbols-outlined text-secondary-700">check_circle</span>
                                </div>
                                <div>
                                    <h2 className="font-display text-lg font-bold text-ink-900">Review &amp; Konfirmasi</h2>
                                    <p className="text-xs text-ink-500">Pastikan semua informasi sudah benar</p>
                                </div>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                {/* Preview Card */}
                                <div className="bg-chip/40 rounded-xl p-6 border border-ink-300">
                                    <h3 className="text-sm font-bold text-ink-500 uppercase tracking-wider mb-4">Preview Toko</h3>
                                    {previewImage && (
                                        <img src={previewImage} alt="Preview" className="w-full h-40 object-cover rounded-xl mb-4" />
                                    )}
                                    <h4 className="font-display text-xl font-bold text-ink-900">{data.name || 'Nama Toko'}</h4>
                                    <p className="text-sm text-ink-500 mt-1 line-clamp-2">{data.description || 'Deskripsi toko...'}</p>
                                    <div className="flex flex-wrap items-center gap-2 mt-4">
                                        <span className="inline-flex items-center gap-1 text-xs font-bold text-primary bg-primary/10 px-3 py-1 rounded-full">
                                            <span className="material-symbols-outlined text-[14px]">sell</span>
                                            Rp {Number(data.price || 0).toLocaleString('id-ID')}
                                        </span>
                                        <span className="inline-flex items-center gap-1 text-xs font-bold text-ink-600 bg-ink-100 px-3 py-1 rounded-full">
                                            <span className="material-symbols-outlined text-[14px]">category</span>
                                            {categories.find((c) => c.id === Number(data.category_id))?.name || '-'}
                                        </span>
                                        {selectedRegionName && (
                                            <span className="inline-flex items-center gap-1 text-xs font-bold text-secondary-700 bg-secondary/15 px-3 py-1 rounded-full">
                                                <span className="material-symbols-outlined text-[14px]">location_city</span>
                                                {selectedRegionName}
                                            </span>
                                        )}
                                    </div>
                                </div>

                                {/* Details Summary */}
                                <div className="space-y-3">
                                    <h3 className="text-sm font-bold text-ink-500 uppercase tracking-wider mb-2">
                                        Detail Informasi
                                    </h3>
                                    {[
                                        { label: 'Nama Toko', value: data.name, icon: 'store' },
                                        {
                                            label: 'Kategori',
                                            value: categories.find((c) => c.id === Number(data.category_id))?.name || '-',
                                            icon: 'category',
                                        },
                                        { label: 'Wilayah', value: selectedRegionName || 'Belum dipilih', icon: 'location_city' },
                                        {
                                            label: 'Harga Rata-rata',
                                            value: `Rp ${Number(data.price || 0).toLocaleString('id-ID')}`,
                                            icon: 'sell',
                                        },
                                        { label: 'Koordinat', value: `${data.latitude}, ${data.longitude}`, icon: 'location_on' },
                                        { label: 'Jam Operasional', value: data.operating_hours || 'Belum diisi', icon: 'schedule' },
                                        { label: 'Telepon / WA', value: data.phone || 'Belum diisi', icon: 'phone' },
                                    ].map((item) => (
                                        <div key={item.label} className="flex items-center gap-3 p-3 bg-ink-50 rounded-xl">
                                            <span className="material-symbols-outlined text-ink-400 text-lg">{item.icon}</span>
                                            <div>
                                                <p className="text-[11px] text-ink-400 font-bold uppercase tracking-wider">
                                                    {item.label}
                                                </p>
                                                <p className="text-sm font-semibold text-ink-900">{item.value || '-'}</p>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Navigation Buttons */}
                    <div className="flex items-center justify-between mt-8">
                        <button
                            type="button"
                            onClick={() => setStep(Math.max(1, step - 1))}
                            className={`flex items-center gap-2 px-6 py-3 rounded-xl text-sm font-bold transition-all cursor-pointer ${
                                step === 1
                                    ? 'opacity-0 pointer-events-none'
                                    : 'text-ink-600 bg-surface border border-ink-300 hover:bg-ink-50'
                            }`}
                        >
                            <span className="material-symbols-outlined text-lg">arrow_back</span>
                            Kembali
                        </button>

                        {step < 4 ? (
                            <button
                                type="button"
                                onClick={() => setStep(Math.min(4, step + 1))}
                                disabled={!canProceed()}
                                className="flex items-center gap-2 px-6 py-3 rounded-xl text-sm font-bold bg-primary text-white hover:bg-primary/90 transition-all shadow-md shadow-primary/20 disabled:opacity-40 disabled:hover:bg-primary disabled:shadow-none cursor-pointer"
                            >
                                Lanjutkan
                                <span className="material-symbols-outlined text-lg">arrow_forward</span>
                            </button>
                        ) : (
                            <button
                                type="submit"
                                disabled={processing}
                                className="flex items-center gap-2 px-8 py-3 rounded-xl text-sm font-bold bg-secondary text-white hover:bg-secondary-600 transition-all shadow-md shadow-secondary/20 disabled:opacity-50 cursor-pointer"
                            >
                                <span className="material-symbols-outlined text-lg">check</span>
                                {processing ? 'Menyimpan...' : shop ? 'Simpan Perubahan' : 'Ajukan Toko'}
                            </button>
                        )}
                    </div>
                </form>
            </div>
        </>
    );
}

RegisterShop.layout = (page: React.ReactNode) => <MerchantLayout activeNav="register">{page}</MerchantLayout>;
