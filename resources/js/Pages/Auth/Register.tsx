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
            <div className="relative min-h-screen bg-[#f4ece5] flex items-center justify-center px-4 py-10 sm:px-6 lg:px-8 overflow-hidden">
                {/* Soft organic decorative accents */}
                <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -top-24 -left-24 h-96 w-96 rounded-full bg-primary/10 blur-3xl"
                />
                <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -bottom-28 -right-20 h-[28rem] w-[28rem] rounded-full bg-[#e8a838]/15 blur-3xl"
                />

                {/* Top Floating Back Button */}
                <div className="fixed top-4 left-4 right-4 z-30 flex items-center justify-between pointer-events-none max-w-6xl mx-auto">
                    <Link
                        href="/"
                        className="pointer-events-auto inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-surface/90 hover:bg-surface text-ink-700 hover:text-ink-950 font-bold text-xs shadow-sm border border-ink-200/80 backdrop-blur-md transition-all hover:-translate-x-0.5"
                        aria-label="Kembali ke Beranda"
                    >
                        <span className="material-symbols-outlined text-[17px]">arrow_back</span>
                        <span>Beranda</span>
                    </Link>
                </div>

                {/* Main Split Card */}
                <div className="relative z-10 w-full max-w-5xl bg-surface rounded-[2rem] shadow-[0_24px_70px_-24px_rgba(38,28,23,0.18)] border border-ink-200/90 overflow-hidden grid lg:grid-cols-12">
                    {/* Left Panel: Editorial Copy + Custom Culinary Illustration */}
                    <div className="hidden lg:flex lg:col-span-6 flex-col justify-between bg-[#faf7f2] p-10 xl:p-12 border-r border-ink-200/70">
                        <div>
                            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary/10 text-primary text-[11px] font-extrabold uppercase tracking-wider mb-4">
                                <span className="material-symbols-outlined text-[14px]">auto_stories</span>
                                <span>Bergabung dengan JAVAFood</span>
                            </span>
                            <h1 className="font-editorial text-3xl xl:text-[34px] text-ink-900 leading-[1.14]">
                                Satu akun untuk <em className="serif-accent text-primary">penikmat</em> &amp; mitra warung Jawa.
                            </h1>
                            <p className="text-sm text-ink-500 mt-3 leading-relaxed">
                                Simpan folder favorit, tulis ulasan jujur, atau daftarkan warung tradisional Anda agar lebih mudah ditemukan wisatawan kuliner.
                            </p>
                        </div>

                        <div className="my-6 flex items-center justify-center">
                            <img
                                src="/images/auth-illustration.webp"
                                alt="Ilustrasi Komunitas Kuliner JAVAFood"
                                className="w-full max-w-[380px] h-auto object-contain rounded-2xl mix-blend-multiply select-none"
                            />
                        </div>

                        <div className="grid grid-cols-2 gap-2.5 text-[11px]">
                            <div className="p-3 rounded-2xl bg-white border border-ink-200/80 shadow-2xs">
                                <p className="font-extrabold text-ink-900 flex items-center gap-1.5">
                                    <span className="material-symbols-outlined text-primary text-[16px]">explore</span>
                                    Penikmat Kuliner
                                </p>
                                <p className="text-ink-500 mt-0.5 leading-snug">Favorit, ulasan foto, rute wisata &amp; voucher mitra.</p>
                            </div>
                            <div className="p-3 rounded-2xl bg-white border border-ink-200/80 shadow-2xs">
                                <p className="font-extrabold text-ink-900 flex items-center gap-1.5">
                                    <span className="material-symbols-outlined text-emerald-700 text-[16px]">storefront</span>
                                    Mitra Warung
                                </p>
                                <p className="text-ink-500 mt-0.5 leading-snug">Kelola profil toko, daftar menu &amp; promosi resmi.</p>
                            </div>
                        </div>
                    </div>

                    {/* Right Panel: Registration Form on Top + Google Sign-Up Below */}
                    <div className="lg:col-span-6 p-7 sm:p-10 xl:p-11 flex flex-col justify-center bg-surface">
                        <div className="w-full max-w-md mx-auto">
                            <Link href="/" className="inline-flex items-center gap-2.5 mb-5 group">
                                <img
                                    src="/images/javafood-logo.png?v=3"
                                    alt="JAVAFood Logo"
                                    className="h-10 w-10 rounded-xl object-contain bg-white border border-primary/20 p-1 shadow-xs group-hover:scale-105 transition-transform"
                                />
                                <div>
                                    <div className="font-display text-lg font-extrabold tracking-tight text-ink-900 leading-none">
                                        JAVA<span className="text-primary">Food</span> Explorer
                                    </div>
                                    <p className="text-[11px] font-medium text-ink-400 mt-1">
                                        Buat akun baru dalam hitungan detik
                                    </p>
                                </div>
                            </Link>

                            <h2 className="font-display text-2xl font-extrabold text-ink-900 mb-1">Buat akun baru</h2>
                            <p className="text-sm text-ink-500 mb-5">Pilih peran akun Anda di ekosistem kuliner JAVAFood.</p>

                            {flash?.error && (
                                <div className="mb-4 p-3.5 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold flex items-start gap-2.5">
                                    <span className="material-symbols-outlined text-[18px] shrink-0 mt-0.5">error</span>
                                    <span>{flash.error}</span>
                                </div>
                            )}

                            <form onSubmit={submit} className="space-y-3.5">
                                {/* Role Picker */}
                                <div className="grid grid-cols-2 gap-2.5">
                                    <button
                                        type="button"
                                        onClick={() => setData('role', 'user')}
                                        className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                                            data.role === 'user'
                                                ? 'border-primary bg-primary/8 ring-1 ring-primary/30 shadow-2xs'
                                                : 'border-ink-300 bg-background-light/40 hover:border-ink-400'
                                        }`}
                                    >
                                        <div className="flex items-center justify-between mb-1">
                                            <span className={`material-symbols-outlined text-[19px] ${data.role === 'user' ? 'text-primary fill-icon' : 'text-ink-500'}`}>
                                                explore
                                            </span>
                                            {data.role === 'user' && (
                                                <span className="text-[10px] font-extrabold text-primary uppercase">Dipilih</span>
                                            )}
                                        </div>
                                        <p className="text-xs font-extrabold text-ink-900">Penikmat Kuliner</p>
                                        <p className="text-[11px] text-ink-500 leading-snug mt-0.5">Simpan favorit &amp; ulasan</p>
                                    </button>

                                    <button
                                        type="button"
                                        onClick={() => setData('role', 'merchant')}
                                        className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                                            data.role === 'merchant'
                                                ? 'border-primary bg-primary/8 ring-1 ring-primary/30 shadow-2xs'
                                                : 'border-ink-300 bg-background-light/40 hover:border-ink-400'
                                        }`}
                                    >
                                        <div className="flex items-center justify-between mb-1">
                                            <span className={`material-symbols-outlined text-[19px] ${data.role === 'merchant' ? 'text-primary fill-icon' : 'text-ink-500'}`}>
                                                storefront
                                            </span>
                                            {data.role === 'merchant' && (
                                                <span className="text-[10px] font-extrabold text-primary uppercase">Dipilih</span>
                                            )}
                                        </div>
                                        <p className="text-xs font-extrabold text-ink-900">Mitra Warung</p>
                                        <p className="text-[11px] text-ink-500 leading-snug mt-0.5">Kelola warung &amp; menu</p>
                                    </button>
                                </div>

                                {/* Name */}
                                <div>
                                    <label className="block text-xs font-bold text-ink-700 mb-1 uppercase tracking-wide">
                                        Nama Lengkap
                                    </label>
                                    <div className="relative">
                                        <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-400 text-[19px] pointer-events-none">
                                            person
                                        </span>
                                        <input
                                            type="text"
                                            value={data.name}
                                            onChange={(e) => setData('name', e.target.value)}
                                            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-ink-300 bg-background-light/40 focus:bg-surface text-sm font-medium focus:border-primary focus:ring-2 focus:ring-primary/15 outline-none transition-all"
                                            placeholder="Nama lengkap Anda"
                                            required
                                        />
                                    </div>
                                    {errors.name && <p className="text-red-600 text-xs mt-1">{errors.name}</p>}
                                </div>

                                {/* Email */}
                                <div>
                                    <label className="block text-xs font-bold text-ink-700 mb-1 uppercase tracking-wide">
                                        Email
                                    </label>
                                    <div className="relative">
                                        <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-400 text-[19px] pointer-events-none">
                                            mail
                                        </span>
                                        <input
                                            type="email"
                                            value={data.email}
                                            onChange={(e) => setData('email', e.target.value)}
                                            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-ink-300 bg-background-light/40 focus:bg-surface text-sm font-medium focus:border-primary focus:ring-2 focus:ring-primary/15 outline-none transition-all"
                                            placeholder="contoh@email.com"
                                            required
                                        />
                                    </div>
                                    {errors.email && <p className="text-red-600 text-xs mt-1">{errors.email}</p>}
                                </div>

                                {/* Password + Confirm side-by-side on sm+ */}
                                <div className="grid sm:grid-cols-2 gap-3">
                                    <div>
                                        <label className="block text-xs font-bold text-ink-700 mb-1 uppercase tracking-wide">
                                            Password
                                        </label>
                                        <div className="relative">
                                            <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-400 text-[18px] pointer-events-none">
                                                lock
                                            </span>
                                            <input
                                                type={showPassword ? 'text' : 'password'}
                                                value={data.password}
                                                onChange={(e) => setData('password', e.target.value)}
                                                className="w-full pl-10 pr-9 py-2.5 rounded-xl border border-ink-300 bg-background-light/40 focus:bg-surface text-sm font-medium focus:border-primary focus:ring-2 focus:ring-primary/15 outline-none transition-all"
                                                placeholder="Min. 8 karakter"
                                                required
                                            />
                                            <button
                                                type="button"
                                                onClick={() => setShowPassword((s) => !s)}
                                                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-ink-400 hover:text-ink-700 cursor-pointer"
                                                aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                                            >
                                                <span className="material-symbols-outlined text-[18px]">
                                                    {showPassword ? 'visibility' : 'visibility_off'}
                                                </span>
                                            </button>
                                        </div>
                                        {errors.password && <p className="text-red-600 text-xs mt-1">{errors.password}</p>}
                                    </div>

                                    <div>
                                        <label className="block text-xs font-bold text-ink-700 mb-1 uppercase tracking-wide">
                                            Konfirmasi
                                        </label>
                                        <div className="relative">
                                            <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-400 text-[18px] pointer-events-none">
                                                lock
                                            </span>
                                            <input
                                                type={showPassword ? 'text' : 'password'}
                                                value={data.password_confirmation}
                                                onChange={(e) => setData('password_confirmation', e.target.value)}
                                                className="w-full pl-10 pr-3 py-2.5 rounded-xl border border-ink-300 bg-background-light/40 focus:bg-surface text-sm font-medium focus:border-primary focus:ring-2 focus:ring-primary/15 outline-none transition-all"
                                                placeholder="Ulangi password"
                                                required
                                            />
                                        </div>
                                    </div>
                                </div>

                                <button
                                    type="submit"
                                    disabled={processing}
                                    className="w-full py-3.5 bg-primary text-white rounded-xl font-bold text-sm hover:bg-primary/90 transition-all duration-200 hover:-translate-y-0.5 shadow-lg shadow-primary/20 hover:shadow-xl hover:shadow-primary/25 disabled:opacity-50 disabled:transform-none flex items-center justify-center gap-2 cursor-pointer"
                                >
                                    <span>{processing ? 'Memproses...' : 'Daftar Sekarang'}</span>
                                    {!processing && <span className="material-symbols-outlined text-[18px]">arrow_forward</span>}
                                </button>
                            </form>

                            {/* Divider */}
                            <div className="relative flex items-center justify-center my-4">
                                <div className="border-t border-ink-200 w-full" />
                                <span className="bg-surface px-3 text-[11px] font-bold uppercase tracking-wider text-ink-400 whitespace-nowrap">
                                    atau daftar cepat dengan
                                </span>
                                <div className="border-t border-ink-200 w-full" />
                            </div>

                            {/* Google Sign-Up Button (Bottom, inheriting selected role) */}
                            <a
                                href={`/auth/google/redirect?role=${data.role}`}
                                className="w-full py-3 px-4 bg-surface border border-ink-300 text-ink-800 rounded-xl font-bold text-sm hover:bg-background-light hover:border-ink-400 transition-all duration-200 shadow-2xs flex items-center justify-center gap-3"
                            >
                                <GoogleLogo />
                                <span>
                                    Daftar dengan Google ({data.role === 'merchant' ? 'Mitra Warung' : 'Penikmat Kuliner'})
                                </span>
                            </a>

                            <p className="text-sm text-ink-500 text-center mt-5">
                                Sudah punya akun?{' '}
                                <Link href="/login" className="text-primary font-bold hover:underline">
                                    Masuk di sini
                                </Link>
                            </p>
                        </div>
                    </div>
                </div>
            </div>
        </>
    );
}
