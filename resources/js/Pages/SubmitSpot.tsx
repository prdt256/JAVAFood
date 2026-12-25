import React, { useMemo, useState } from 'react';
import { Head, useForm, usePage } from '@inertiajs/react';
import AdminLayout from '@/Layouts/AdminLayout';
import LocationPickerMap from '@/Components/LocationPickerMap';
import { formatRibuan, matchRegionTag, parseRibuan, splitTagsByRegion } from '@/utils/tagHelpers';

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

export default function SubmitSpot() {
    const { categories = [], tags = [] } = usePage<{ categories: Category[]; tags: Tag[] }>().props;
    const { regionTags, attributeTags } = useMemo(() => splitTagsByRegion(tags), [tags]);

    const [selectedRegionTagId, setSelectedRegionTagId] = useState<string>('');
    const [selectedAttrTagIds, setSelectedAttrTagIds] = useState<number[]>([]);
    const [previewImages, setPreviewImages] = useState<string[]>([]);
    const [addressEditedManually, setAddressEditedManually] = useState<boolean>(false);
    const [suggestedMapAddress, setSuggestedMapAddress] = useState<string>('');

    const { data, setData, post, processing, errors } = useForm({
        name: '',
        description: '',
        category_id: '',
        address: '',
        latitude: '',
        longitude: '',
        price: '',
        opening_hours: '',
        contact_phone: '',
        menu_items: [{ name: '', price: '', original_price: '', badge: '', desc: '' }] as MenuItemForm[],
        tags: [] as number[],
        photos: [] as File[],
    });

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

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files) {
            const filesArray = Array.from(e.target.files).slice(0, 3);
            setData('photos', filesArray);
            setPreviewImages(filesArray.map((f) => URL.createObjectURL(f)));
        }
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        post('/spot/submit', {
            forceFormData: true,
        });
    };

    const cardStyle: React.CSSProperties = {
        background: 'var(--color-admin-surface)',
        border: '1px solid var(--color-admin-line)',
        borderRadius: 18,
        padding: 24,
    };

    const inputStyle: React.CSSProperties = {
        width: '100%',
        padding: '11px 14px',
        fontSize: 13.5,
        borderRadius: 12,
        border: '1px solid var(--color-admin-line)',
        background: 'var(--color-admin-bg)',
        color: 'var(--color-admin-ink)',
        outline: 'none',
        fontFamily: 'var(--font-sans)',
    };

    const labelStyle: React.CSSProperties = {
        display: 'block',
        fontSize: 13,
        fontWeight: 700,
        color: 'var(--color-admin-ink)',
        marginBottom: 6,
    };

    return (
        <AdminLayout title="Tambah Tempat">
            <Head title="Tambah Tempat Kuliner — Admin" />

            <div className="max-w-4xl">
                <div className="mb-6">
                    <h1
                        className="hidden md:block"
                        style={{ fontFamily: 'var(--font-admin-display)', fontSize: 22, fontWeight: 700, marginBottom: 4 }}
                    >
                        Tambah Tempat Kuliner
                    </h1>
                    <p style={{ fontSize: 12.5, color: 'var(--color-admin-mut)' }}>
                        Tempat kuliner yang ditambahkan oleh Admin akan langsung disetujui dan tampil di halaman Jelajah.
                    </p>
                </div>

                <form onSubmit={handleSubmit} className="space-y-6">
                    {/* Info Dasar */}
                    <div style={cardStyle} className="space-y-4">
                        <h2 style={{ fontFamily: 'var(--font-admin-display)', fontSize: 15.5, fontWeight: 700 }}>
                            Informasi Tempat
                        </h2>

                        <div>
                            <label style={labelStyle}>Nama Tempat *</label>
                            <input
                                type="text"
                                value={data.name}
                                onChange={(e) => setData('name', e.target.value)}
                                placeholder="Contoh: Warung Soto Bangkong Semarang"
                                style={inputStyle}
                                required
                            />
                            {errors.name && <p style={{ color: '#ff8a68', fontSize: 12, marginTop: 4 }}>{errors.name}</p>}
                        </div>

                        <div>
                            <label style={labelStyle}>Deskripsi *</label>
                            <textarea
                                value={data.description}
                                onChange={(e) => setData('description', e.target.value)}
                                placeholder="Ceritakan cita rasa, menu andalan, dan keunikan tempat kuliner ini..."
                                rows={4}
                                style={{ ...inputStyle, resize: 'vertical' }}
                                required
                            />
                            {errors.description && <p style={{ color: '#ff8a68', fontSize: 12, marginTop: 4 }}>{errors.description}</p>}
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                                <label style={labelStyle}>Kategori *</label>
                                <select
                                    value={data.category_id}
                                    onChange={(e) => setData('category_id', e.target.value)}
                                    style={inputStyle}
                                    required
                                >
                                    <option value="">-- Pilih kategori --</option>
                                    {categories.map((cat) => (
                                        <option key={cat.id} value={cat.id}>
                                            {cat.name}
                                        </option>
                                    ))}
                                </select>
                                {errors.category_id && <p style={{ color: '#ff8a68', fontSize: 12, marginTop: 4 }}>{errors.category_id}</p>}
                            </div>

                            <div>
                                <label style={labelStyle}>Wilayah / Daerah</label>
                                <select
                                    value={selectedRegionTagId}
                                    onChange={(e) => handleRegionChange(e.target.value)}
                                    style={inputStyle}
                                >
                                    <option value="">-- Pilih wilayah / kota --</option>
                                    {regionTags.map((region) => (
                                        <option key={region.id} value={region.id}>
                                            {region.name}
                                        </option>
                                    ))}
                                </select>
                            </div>
                        </div>

                        {/* Culinary Attribute Tags (non-region only) */}
                        {attributeTags.length > 0 && (
                            <div>
                                <label style={labelStyle}>
                                    Tag Kuliner{' '}
                                    <span style={{ fontWeight: 500, color: 'var(--color-admin-mut)', fontSize: 12 }}>
                                        (opsional — ciri khas tempat &amp; makanan)
                                    </span>
                                </label>
                                <div className="flex flex-wrap gap-2">
                                    {attributeTags.map((tag) => {
                                        const active = selectedAttrTagIds.includes(tag.id);
                                        return (
                                            <button
                                                key={tag.id}
                                                type="button"
                                                onClick={() => handleTagToggle(tag.id)}
                                                style={{
                                                    padding: '7px 13px',
                                                    borderRadius: 999,
                                                    fontSize: 12,
                                                    fontWeight: active ? 700 : 500,
                                                    cursor: 'pointer',
                                                    border: active
                                                        ? '1.5px solid var(--color-admin-accent)'
                                                        : '1px solid var(--color-admin-line)',
                                                    background: active ? 'rgba(224,138,62,.18)' : 'var(--color-admin-bg)',
                                                    color: active ? 'var(--color-admin-accent)' : 'var(--color-admin-mut)',
                                                    transition: 'all 0.15s',
                                                }}
                                            >
                                                {tag.name}
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Lokasi & Peta Interaktif */}
                    <div style={cardStyle} className="space-y-4">
                        <div>
                            <h2 style={{ fontFamily: 'var(--font-admin-display)', fontSize: 15.5, fontWeight: 700 }}>
                                Lokasi &amp; Titik Peta
                            </h2>
                            <p style={{ fontSize: 12, color: 'var(--color-admin-mut)', marginTop: 2 }}>
                                Cari alamat, gunakan GPS, atau klik langsung pada peta untuk menentukan titik koordinat.
                            </p>
                        </div>

                        <LocationPickerMap
                            theme="dark"
                            autoLocate={true}
                            latitude={data.latitude}
                            longitude={data.longitude}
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
                                if (regionHints.length > 0 && !selectedRegionTagId) {
                                    const matched = matchRegionTag(regionHints, regionTags);
                                    if (matched) {
                                        handleRegionChange(String(matched.id));
                                    }
                                }
                            }}
                        />

                        <div>
                            <div className="flex items-center justify-between gap-2 mb-1.5">
                                <label style={{ ...labelStyle, marginBottom: 0 }}>Alamat Lengkap</label>
                                {suggestedMapAddress && suggestedMapAddress !== data.address && (
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setData('address', suggestedMapAddress);
                                            setAddressEditedManually(false);
                                            setSuggestedMapAddress('');
                                        }}
                                        style={{
                                            fontSize: 11,
                                            fontWeight: 700,
                                            color: 'var(--color-admin-accent)',
                                            background: 'none',
                                            border: 'none',
                                            cursor: 'pointer',
                                        }}
                                    >
                                        Pakai alamat dari titik peta
                                    </button>
                                )}
                            </div>
                            <input
                                type="text"
                                value={data.address}
                                onChange={(e) => {
                                    setAddressEditedManually(e.target.value.trim().length > 0);
                                    setData('address', e.target.value);
                                }}
                                placeholder="Otomatis terisi mengikuti titik GPS / peta — bisa dikoreksi manual"
                                style={inputStyle}
                            />
                            {errors.address && <p style={{ color: '#ff8a68', fontSize: 12, marginTop: 4 }}>{errors.address}</p>}
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div>
                                <label style={labelStyle}>Latitude *</label>
                                <input
                                    type="text"
                                    value={data.latitude}
                                    onChange={(e) => setData('latitude', e.target.value)}
                                    placeholder="-6.982200"
                                    style={inputStyle}
                                    required
                                />
                                {errors.latitude && <p style={{ color: '#ff8a68', fontSize: 12, marginTop: 4 }}>{errors.latitude}</p>}
                            </div>
                            <div>
                                <label style={labelStyle}>Longitude *</label>
                                <input
                                    type="text"
                                    value={data.longitude}
                                    onChange={(e) => setData('longitude', e.target.value)}
                                    placeholder="110.418000"
                                    style={inputStyle}
                                    required
                                />
                                {errors.longitude && <p style={{ color: '#ff8a68', fontSize: 12, marginTop: 4 }}>{errors.longitude}</p>}
                            </div>
                        </div>
                    </div>

                    {/* Harga, Jam, Kontak & Foto */}
                    <div style={cardStyle} className="space-y-4">
                        <h2 style={{ fontFamily: 'var(--font-admin-display)', fontSize: 15.5, fontWeight: 700 }}>
                            Harga, Operasional &amp; Foto
                        </h2>

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            <div>
                                <label style={labelStyle}>Harga Rata-rata (Rp) *</label>
                                <div className="relative">
                                    <span
                                        style={{
                                            position: 'absolute',
                                            left: 14,
                                            top: '50%',
                                            transform: 'translateY(-50%)',
                                            fontSize: 13,
                                            fontWeight: 700,
                                            color: 'var(--color-admin-mut)',
                                        }}
                                    >
                                        Rp
                                    </span>
                                    <input
                                        type="text"
                                        inputMode="numeric"
                                        value={formatRibuan(data.price)}
                                        onChange={(e) => setData('price', parseRibuan(e.target.value))}
                                        placeholder="25.000"
                                        style={{ ...inputStyle, paddingLeft: 42 }}
                                        required
                                    />
                                </div>
                                {errors.price && <p style={{ color: '#ff8a68', fontSize: 12, marginTop: 4 }}>{errors.price}</p>}
                            </div>

                            <div>
                                <label style={labelStyle}>Jam Operasional</label>
                                <input
                                    type="text"
                                    value={data.opening_hours}
                                    onChange={(e) => setData('opening_hours', e.target.value)}
                                    placeholder="Contoh: 08:00 - 22:00 WIB"
                                    style={inputStyle}
                                />
                            </div>

                            <div>
                                <label style={labelStyle}>No. WhatsApp Tempat</label>
                                <input
                                    type="text"
                                    value={data.contact_phone}
                                    onChange={(e) => setData('contact_phone', e.target.value)}
                                    placeholder="Contoh: 6281234567890"
                                    style={inputStyle}
                                />
                            </div>
                        </div>

                        {/* Daftar Menu & Harga */}
                        <div
                            style={{
                                background: 'var(--color-admin-bg)',
                                border: '1px solid var(--color-admin-line)',
                                borderRadius: 16,
                                padding: 16,
                            }}
                            className="space-y-4"
                        >
                            <div className="flex items-center justify-between gap-3">
                                <div>
                                    <span style={{ fontSize: 10.5, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.06em', color: 'var(--color-admin-accent)', display: 'block' }}>
                                        Daftar Menu (Opsional)
                                    </span>
                                    <h3 style={{ fontFamily: 'var(--font-admin-display)', fontSize: 15, fontWeight: 700 }}>
                                        Menu &amp; Harga ({data.menu_items.length})
                                    </h3>
                                </div>
                                <button
                                    type="button"
                                    onClick={addMenuItem}
                                    style={{
                                        display: 'inline-flex',
                                        alignItems: 'center',
                                        gap: 4,
                                        padding: '8px 13px',
                                        borderRadius: 10,
                                        background: 'var(--color-admin-accent)',
                                        color: '#fff',
                                        fontSize: 12,
                                        fontWeight: 700,
                                        border: 'none',
                                        cursor: 'pointer',
                                    }}
                                >
                                    <span className="material-symbols-outlined text-sm">add</span>
                                    Tambah Menu
                                </button>
                            </div>

                            <div className="space-y-3">
                                {data.menu_items.map((item, idx) => (
                                    <div
                                        key={idx}
                                        style={{
                                            background: 'var(--color-admin-surface)',
                                            border: '1px solid var(--color-admin-line)',
                                            borderRadius: 14,
                                            padding: 14,
                                        }}
                                        className="space-y-3"
                                    >
                                        <div className="flex items-center justify-between">
                                            <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--color-admin-accent)' }}>
                                                Menu #{idx + 1}
                                            </span>
                                            {data.menu_items.length > 1 && (
                                                <button
                                                    type="button"
                                                    onClick={() => removeMenuItem(idx)}
                                                    style={{ fontSize: 12, fontWeight: 700, color: '#ff8a68', background: 'none', border: 'none', cursor: 'pointer' }}
                                                >
                                                    Hapus Menu
                                                </button>
                                            )}
                                        </div>

                                        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                                            <div className="sm:col-span-2">
                                                <label style={{ ...labelStyle, fontSize: 11.5 }}>Nama Menu</label>
                                                <input
                                                    type="text"
                                                    value={item.name}
                                                    onChange={(e) => updateMenuItem(idx, 'name', e.target.value)}
                                                    placeholder="Contoh: Soto Ayam Komplit"
                                                    style={{ ...inputStyle, padding: '9px 12px', fontSize: 12.5 }}
                                                />
                                            </div>
                                            <div>
                                                <label style={{ ...labelStyle, fontSize: 11.5 }}>Harga Jual (Rp)</label>
                                                <input
                                                    type="text"
                                                    inputMode="numeric"
                                                    value={formatRibuan(item.price)}
                                                    onChange={(e) => updateMenuItem(idx, 'price', parseRibuan(e.target.value))}
                                                    placeholder="25.000"
                                                    style={{ ...inputStyle, padding: '9px 12px', fontSize: 12.5 }}
                                                />
                                            </div>
                                            <div>
                                                <label style={{ ...labelStyle, fontSize: 11.5 }}>Harga Coret (Rp)</label>
                                                <input
                                                    type="text"
                                                    inputMode="numeric"
                                                    value={formatRibuan(item.original_price)}
                                                    onChange={(e) => updateMenuItem(idx, 'original_price', parseRibuan(e.target.value))}
                                                    placeholder="30.000"
                                                    style={{ ...inputStyle, padding: '9px 12px', fontSize: 12.5 }}
                                                />
                                            </div>
                                        </div>

                                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                            <div>
                                                <label style={{ ...labelStyle, fontSize: 11.5 }}>Label Badge</label>
                                                <input
                                                    type="text"
                                                    value={item.badge}
                                                    onChange={(e) => updateMenuItem(idx, 'badge', e.target.value)}
                                                    placeholder="Contoh: Best Seller"
                                                    style={{ ...inputStyle, padding: '9px 12px', fontSize: 12.5 }}
                                                />
                                            </div>
                                            <div className="sm:col-span-2">
                                                <label style={{ ...labelStyle, fontSize: 11.5 }}>Deskripsi Singkat Menu</label>
                                                <input
                                                    type="text"
                                                    value={item.desc}
                                                    onChange={(e) => updateMenuItem(idx, 'desc', e.target.value)}
                                                    placeholder="Contoh: Kuah rempah hangat dengan perkedel & sate kerang"
                                                    style={{ ...inputStyle, padding: '9px 12px', fontSize: 12.5 }}
                                                />
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>

                        <div>
                            <label style={labelStyle}>
                                Foto Tempat{' '}
                                <span style={{ fontWeight: 500, color: 'var(--color-admin-mut)', fontSize: 12 }}>
                                    (maks. 3 foto, JPG/PNG/WebP di bawah 5MB)
                                </span>
                            </label>

                            {previewImages.length > 0 && (
                                <div className="flex flex-wrap gap-3 mb-3">
                                    {previewImages.map((src, idx) => (
                                        <div
                                            key={idx}
                                            style={{
                                                width: 72,
                                                height: 72,
                                                borderRadius: 12,
                                                overflow: 'hidden',
                                                border: '1px solid var(--color-admin-line)',
                                            }}
                                        >
                                            <img src={src} alt="preview" className="w-full h-full object-cover" />
                                        </div>
                                    ))}
                                </div>
                            )}

                            <label
                                className="flex flex-col items-center gap-1.5 text-center px-4 py-5 rounded-2xl cursor-pointer transition-colors"
                                style={{
                                    border: '1.5px dashed var(--color-admin-accent)',
                                    background: 'rgba(224,138,62,.08)',
                                    color: 'var(--color-admin-accent)',
                                }}
                            >
                                <span className="material-symbols-outlined text-2xl">add_photo_alternate</span>
                                <span style={{ fontSize: 13, fontWeight: 700 }}>
                                    {previewImages.length > 0 ? 'Ganti Foto Terpilih' : 'Klik untuk unggah foto tempat'}
                                </span>
                                <span style={{ fontSize: 11.5, color: 'var(--color-admin-mut)' }}>
                                    Foto close-up makanan biasanya paling menarik perhatian pengunjung
                                </span>
                                <input
                                    type="file"
                                    multiple
                                    accept="image/*"
                                    className="hidden"
                                    onChange={handleFileChange}
                                />
                            </label>
                        </div>
                    </div>

                    <div className="flex justify-end">
                        <button
                            type="submit"
                            disabled={processing}
                            style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: 8,
                                padding: '12px 24px',
                                borderRadius: 12,
                                background: 'var(--color-admin-accent)',
                                color: '#fff',
                                fontSize: 13.5,
                                fontWeight: 700,
                                border: 'none',
                                cursor: processing ? 'not-allowed' : 'pointer',
                                opacity: processing ? 0.6 : 1,
                            }}
                        >
                            <span className="material-symbols-outlined text-lg">publish</span>
                            {processing ? 'Menyimpan...' : 'Simpan & Tayangkan Langsung'}
                        </button>
                    </div>
                </form>
            </div>
        </AdminLayout>
    );
}
