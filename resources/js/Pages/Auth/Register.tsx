import React, { FormEvent, useState } from 'react';
import { Head, Link, useForm, usePage } from '@inertiajs/react';

function GoogleLogo() {
    return (
        <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
            <path
                fill="#4285F4"
                d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.3h6.44a5.5 5.5 0 0 1-2.39 3.61v3h3.87c2.26-2.08 3.57-5.15 3.57-8.64z"
            />
            <path
                fill="#34A853"
                d="M12 24c3.24 0 5.95-1.07 7.93-2.91l-3.87-3c-1.07.72-2.45 1.15-4.06 1.15-3.12 0-5.77-2.11-6.72-4.95H1.28v3.09A12 12 0 0 0 12 24z"
            />
            <path
                fill="#FBBC05"
                d="M5.28 14.29A7.18 7.18 0 0 1 4.9 12c0-.79.14-1.56.38-2.29V6.62H1.28A12 12 0 0 0 0 12c0 1.94.46 3.77 1.28 5.38l4-3.09z"
            />
            <path
                fill="#EA4335"
                d="M12 4.76c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.28 6.62l4 3.09c.95-2.84 3.6-4.95 6.72-4.95z"
            />
        </svg>
    );
}

export default function Register() {
    const { flash } = usePage<{ flash?: { error?: string; success?: string } }>().props;
    const { data, setData, post, processing, errors } = useForm({
        name: '',
        email: '',
        password: '',
        password_confirmation: '',
        role: 'user' as 'user' | 'merchant',
    });
    const [showPassword, setShowPassword] = useState(false);

    const submit = (e: FormEvent) => {
        e.preventDefault();
        post('/register');
    };

    return (
        <>
            <Head title="Daftar Akun" />
            <div className="min-h-screen bg-background-light flex flex-col">
                {/* Hero — mirrors Login, plain warm gradient so text stays legible */}
                <div className="relative h-56 sm:h-64 shrink-0 overflow-hidden bg-[linear-gradient(160deg,var(--color-primary-100)_0%,var(--color-background-light)_65%)]">
                    {/* Top Navigation: Back / Close button */}
                    <div className="absolute top-4 left-4 right-4 z-20 flex items-center justify-between">
                        <Link
                            href="/"
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-surface/90 hover:bg-surface text-ink-700 hover:text-ink-950 font-bold text-xs shadow-sm backdrop-blur-md transition-all hover:scale-105 active:scale-95"
                            aria-label="Kembali ke Beranda"
                        >
                            <span className="material-symbols-outlined text-[18px]">arrow_back</span>
                            <span>Kembali</span>
                        </Link>
                        <Link
                            href="/"
                            className="w-8 h-8 rounded-full bg-surface/90 hover:bg-surface text-ink-500 hover:text-ink-900 flex items-center justify-center shadow-sm backdrop-blur-md transition-all hover:scale-105 active:scale-95"
                            aria-label="Tutup"
                            title="Tutup & Kembali ke Beranda"
                        >
                            <span className="material-symbols-outlined text-[18px]">close</span>
                        </Link>
                    </div>

                    <Link href="/" className="absolute inset-x-0 bottom-5 text-center px-10 flex flex-col items-center">
                        <img
                            src="/images/javafood-logo.png?v=3"
                            alt="JAVAFood Logo"
                            className="h-16 w-16 rounded-2xl object-contain bg-white border border-primary/20 p-1 shadow-md mb-2"
                        />
                        <h1 className="font-display text-2xl font-extrabold tracking-tight text-ink-900">
                            JAVA<span className="text-primary">Food</span> Explorer
                        </h1>
                        <p className="text-xs font-medium text-ink-500 mt-1 leading-relaxed">
                            Temukan kuliner otentik Jawa — lintas Kota & Kabupaten.
                        </p>
                    </Link>
                </div>

                {/* Card */}
                <div className="flex-1 bg-background-light relative z-10 px-5 pt-7 pb-10">
                    <div className="w-full max-w-md mx-auto">
                        <h2 className="font-display text-xl font-bold text-ink-900 mb-1">Buat akun baru</h2>
                        <p className="text-sm text-ink-500 mb-5">Pilih peran akun Anda di ekosistem kuliner JAVAFood.</p>

                        {flash?.error && (
                            <div className="mb-5 p-3.5 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold flex items-start gap-2.5">
                                <span className="material-symbols-outlined text-[18px] shrink-0 mt-0.5">error</span>
                                <span>{flash.error}</span>
                            </div>
                        )}

                        <form onSubmit={submit} className="space-y-4">
                            {/* Role Picker: Penikmat Kuliner vs Pemilik Warung */}
                            <div className="grid grid-cols-2 gap-2.5">
                                <button
                                    type="button"
                                    onClick={() => setData('role', 'user')}
                                    className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer ${
                                        data.role === 'user'
                                            ? 'border-primary bg-primary/8 ring-1 ring-primary/30 shadow-xs'
                                            : 'border-ink-300 bg-surface hover:border-ink-400'
                                    }`}
                                >
                                    <div className="flex items-center justify-between mb-1">
                                        <span className={`material-symbols-outlined text-[20px] ${data.role === 'user' ? 'text-primary fill-icon' : 'text-ink-500'}`}>
                                            explore
                                        </span>
                                        {data.role === 'user' && (
                                            <span className="text-[10px] font-extrabold text-primary uppercase">Dipilih</span>
                                        )}
                                    </div>
                                    <p className="text-xs font-extrabold text-ink-900">Penikmat Kuliner</p>
                                    <p className="text-[11px] text-ink-500 leading-snug mt-0.5">Simpan favorit, ulasan &amp; buah tangan</p>
                                </button>

                                <button
                                    type="button"
                                    onClick={() => setData('role', 'merchant')}
                                    className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer ${
                                        data.role === 'merchant'
                                            ? 'border-primary bg-primary/8 ring-1 ring-primary/30 shadow-xs'
                                            : 'border-ink-300 bg-surface hover:border-ink-400'
                                    }`}
                                >
                                    <div className="flex items-center justify-between mb-1">
                                        <span className={`material-symbols-outlined text-[20px] ${data.role === 'merchant' ? 'text-primary fill-icon' : 'text-ink-500'}`}>
                                            storefront
                                        </span>
                                        {data.role === 'merchant' && (
                                            <span className="text-[10px] font-extrabold text-primary uppercase">Dipilih</span>
                                        )}
                                    </div>
                                    <p className="text-xs font-extrabold text-ink-900">Mitra Warung</p>
                                    <p className="text-[11px] text-ink-500 leading-snug mt-0.5">Daftarkan &amp; kelola menu warung Anda</p>
                                </button>
                            </div>

                            {/* Google Quick Sign-Up inheriting selected role */}
                            <a
                                href={`/auth/google/redirect?role=${data.role}`}
                                className="w-full py-3.5 px-4 bg-surface border border-ink-300 text-ink-800 rounded-full font-bold text-sm hover:bg-ink-100/60 hover:border-ink-400 transition-all duration-300 hover:-translate-y-0.5 shadow-xs hover:shadow-md flex items-center justify-center gap-3"
                            >
                                <GoogleLogo />
                                <span>
                                    Daftar dengan Google ({data.role === 'merchant' ? 'Mitra Warung' : 'Penikmat Kuliner'})
                                </span>
                            </a>

                            <div className="relative flex items-center justify-center">
                                <div className="border-t border-ink-200 w-full" />
                                <span className="bg-background-light px-3 text-xs font-semibold text-ink-400 whitespace-nowrap">
                                    atau daftar manual
                                </span>
                                <div className="border-t border-ink-200 w-full" />
                            </div>
                            {/* Name */}
                            <div>
                                <label className="block text-sm font-bold text-ink-700 mb-2">Nama Lengkap</label>
                                <div className="relative">
                                    <span className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-ink-400 text-[20px] pointer-events-none">
                                        person
                                    </span>
                                    <input
                                        type="text"
                                        value={data.name}
                                        onChange={(e) => setData('name', e.target.value)}
                                        className="w-full pl-11 pr-4 py-3.5 rounded-full border border-ink-300 bg-surface text-sm font-medium focus:border-primary appearance-none outline-none transition-all duration-300 focus:-translate-y-0.5 focus:shadow-md"
                                        placeholder="Nama Anda"
                                        required
                                    />
                                </div>
                                {errors.name && <p className="text-red-600 text-xs mt-1">{errors.name}</p>}
                            </div>

                            {/* Email */}
                            <div>
                                <label className="block text-sm font-bold text-ink-700 mb-2">Email</label>
                                <div className="relative">
                                    <span className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-ink-400 text-[20px] pointer-events-none">
                                        mail
                                    </span>
                                    <input
                                        type="email"
                                        value={data.email}
                                        onChange={(e) => setData('email', e.target.value)}
                                        className="w-full pl-11 pr-4 py-3.5 rounded-full border border-ink-300 bg-surface text-sm font-medium focus:border-primary appearance-none outline-none transition-all duration-300 focus:-translate-y-0.5 focus:shadow-md"
                                        placeholder="contoh@email.com"
                                        required
                                    />
                                </div>
                                {errors.email && <p className="text-red-600 text-xs mt-1">{errors.email}</p>}
                            </div>

                            {/* Password */}
                            <div>
                                <label className="block text-sm font-bold text-ink-700 mb-2">Password</label>
                                <div className="relative">
                                    <span className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-ink-400 text-[20px] pointer-events-none">
                                        lock
                                    </span>
                                    <input
                                        type={showPassword ? 'text' : 'password'}
                                        value={data.password}
                                        onChange={(e) => setData('password', e.target.value)}
                                        className="w-full pl-11 pr-11 py-3.5 rounded-full border border-ink-300 bg-surface text-sm font-medium focus:border-primary appearance-none outline-none transition-all duration-300 focus:-translate-y-0.5 focus:shadow-md"
                                        placeholder="Minimal 8 karakter"
                                        required
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowPassword((s) => !s)}
                                        className="absolute right-4 top-1/2 -translate-y-1/2 text-ink-400"
                                        aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                                    >
                                        <span className="material-symbols-outlined text-[20px]">
                                            {showPassword ? 'visibility' : 'visibility_off'}
                                        </span>
                                    </button>
                                </div>
                                {errors.password && <p className="text-red-600 text-xs mt-1">{errors.password}</p>}
                            </div>

                            {/* Confirm Password */}
                            <div>
                                <label className="block text-sm font-bold text-ink-700 mb-2">Konfirmasi Password</label>
                                <div className="relative">
                                    <span className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-ink-400 text-[20px] pointer-events-none">
                                        lock
                                    </span>
                                    <input
                                        type={showPassword ? 'text' : 'password'}
                                        value={data.password_confirmation}
                                        onChange={(e) => setData('password_confirmation', e.target.value)}
                                        className="w-full pl-11 pr-4 py-3.5 rounded-full border border-ink-300 bg-surface text-sm font-medium focus:border-primary appearance-none outline-none transition-all duration-300 focus:-translate-y-0.5 focus:shadow-md"
                                        placeholder="Ulangi password"
                                        required
                                    />
                                </div>
                            </div>

                            {/* Submit */}
                            <button
                                type="submit"
                                disabled={processing}
                                className="w-full py-3.5 bg-primary text-white rounded-full font-bold text-sm hover:bg-primary/90 transition-all duration-300 hover:-translate-y-0.5 shadow-lg shadow-primary/20 hover:shadow-xl hover:shadow-primary/30 disabled:opacity-50 disabled:transform-none"
                            >
                                {processing ? 'Memproses...' : 'Daftar'}
                            </button>
                        </form>

                        <p className="text-sm text-ink-500 text-center mt-6">
                            Sudah punya akun?{' '}
                            <Link href="/login" className="text-primary font-bold hover:underline">
                                Masuk di sini
                            </Link>
                        </p>
                    </div>
                </div>
            </div>
        </>
    );
}
