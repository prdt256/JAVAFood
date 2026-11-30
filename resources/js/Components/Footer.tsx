import React from 'react';
import { Link, usePage } from '@inertiajs/react';
import { WhatsAppIcon, TelegramIcon, ThreadsIcon, InstagramIcon } from '@/Components/BrandIcons';

const colLinkClass =
    'text-ink-600 hover:text-primary transition-colors duration-200 text-sm font-medium inline-block py-0.5';

export default function Footer() {
    const { auth } = usePage<any>().props;
    const userRole = auth?.user?.role;

    const scrollToTop = () => window.scrollTo({ top: 0, behavior: 'smooth' });

    return (
        <footer className="relative mt-16 md:mt-24 border-t border-ink-300/80 bg-surface rounded-t-4xl sm:rounded-t-[44px] shadow-[0_-12px_40px_-20px_rgba(38,25,17,0.08)] px-5 md:px-10 lg:px-12 pt-16 sm:pt-20 md:pt-24 pb-10 sm:pb-12 min-h-[68svh] md:min-h-[72svh] flex flex-col justify-between overflow-hidden">
            <div className="max-w-7xl w-full mx-auto flex-1 flex flex-col justify-between">
                {/* 4-Column Structured Footer (Yummy + La Liste Spacious Proportions) */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-[1.35fr_1fr_1fr_1.15fr] gap-10 lg:gap-10 pb-12">
                    {/* Column 1: Brand Identity */}
                    <div>
                        <Link href="/" prefetch className="inline-flex items-center gap-3 group">
                            <img
                                src="/images/javafood-logo.png?v=3"
                                alt="JAVAFood Logo"
                                decoding="async"
                                className="h-11 w-11 rounded-2xl object-contain bg-white border border-primary/20 p-1 shadow-xs group-hover:scale-105 transition-transform"
                            />
                            <span className="font-display text-xl font-extrabold text-ink-900 tracking-tight">
                                JAVA<span className="text-primary">Food</span>
                            </span>
                        </Link>
                        <p className="text-sm text-ink-600 mt-3.5 max-w-xs leading-relaxed">
                            Direktori kurasi kuliner otentik Pulau Jawa dengan cerita di balik tiap racikan, kisaran harga warung asli, dan peta lokasi presisi.
                        </p>
                    </div>

                    {/* Column 2: Konten JAVAFood */}
                    <div>
                        <h3 className="font-display text-sm font-extrabold text-ink-900 tracking-tight mb-3.5">
                            Konten JAVAFood
                        </h3>
                        <ul className="space-y-2">
                            <li>
                                <Link href="/" prefetch className={colLinkClass}>
                                    Beranda Kurasi
                                </Link>
                            </li>
                            <li>
                                <Link href="/jelajah" prefetch className={colLinkClass}>
                                    Telusuri &amp; Unggulan
                                </Link>
                            </li>
                            <li>
                                <Link href="/jelajah#rekomendasi-hari-ini" className={colLinkClass}>
                                    Rekomendasi Hari Ini
                                </Link>
                            </li>
                            <li>
                                <Link href="/jelajah#peta-kuliner" className={colLinkClass}>
                                    Peta Kuliner Jawa
                                </Link>
                            </li>
                            <li>
                                <Link href="/favorites" className={colLinkClass}>
                                    Tempat Favorit Saya
                                </Link>
                            </li>
                        </ul>
                    </div>

                    {/* Column 3: Tentang JAVAFood */}
                    <div>
                        <h3 className="font-display text-sm font-extrabold text-ink-900 tracking-tight mb-3.5">
                            Tentang JAVAFood
                        </h3>
                        <ul className="space-y-2">
                            <li>
                                <Link href="/about" prefetch className={colLinkClass}>
                                    Kisah &amp; Prinsip Kurasi
                                </Link>
                            </li>
                            <li>
                                <Link href="/about#dapur-jawa" className={colLinkClass}>
                                    Empat Ranah Dapur Jawa
                                </Link>
                            </li>
                            <li>
                                <Link
                                    href={userRole === 'merchant' ? '/merchant/dashboard' : userRole === 'admin' ? '/admin/dashboard' : '/register'}
                                    className={colLinkClass}
                                >
                                    {userRole === 'merchant' ? 'Studio Mitra Warung' : userRole === 'admin' ? 'Panel Kurator Admin' : 'Gabung Mitra Warung'}
                                </Link>
                            </li>
                            <li>
                                <Link href="/membership" prefetch className={colLinkClass}>
                                    Membership &amp; Buah Tangan
                                </Link>
                            </li>
                            <li>
                                <Link href="/profile#cs" className={colLinkClass}>
                                    Masukan &amp; Bantuan CS
                                </Link>
                            </li>
                        </ul>
                    </div>

                    {/* Column 4: Kontak Kami & Ikuti Kami */}
                    <div>
                        <h3 className="font-display text-sm font-extrabold text-ink-900 tracking-tight mb-3.5">
                            Kontak Kami:
                        </h3>
                        <div className="space-y-2.5 text-sm text-ink-700 font-medium mb-6">
                            <a
                                href="https://t.me/+6281575885658"
                                target="_blank"
                                rel="noopener noreferrer"
                                className="flex items-center gap-2.5 hover:text-primary transition-colors"
                            >
                                <span className="w-7 h-7 rounded-lg bg-ink-200/70 text-ink-700 flex items-center justify-center shrink-0">
                                    <span className="material-symbols-outlined text-[16px]">call</span>
                                </span>
                                <span>+62 815-7588-5658</span>
                            </a>
                            <a
                                href="https://whatsapp.com/channel/0029VbDtLar0QeamTbcJme1F"
                                target="_blank"
                                rel="noopener noreferrer"
                                className="flex items-center gap-2.5 hover:text-primary transition-colors"
                            >
                                <span className="w-7 h-7 rounded-lg bg-ink-200/70 text-ink-700 flex items-center justify-center shrink-0">
                                    <span className="material-symbols-outlined text-[16px]">campaign</span>
                                </span>
                                <span>Saluran Resmi JAVAFood</span>
                            </a>
                        </div>

                        <h4 className="font-display text-sm font-extrabold text-ink-900 tracking-tight mb-3">
                            Ikuti Kami:
                        </h4>
                        <div className="flex items-center gap-2.5">
                            <a
                                href="https://whatsapp.com/channel/0029VbDtLar0QeamTbcJme1F"
                                target="_blank"
                                rel="noopener noreferrer"
                                title="Saluran WhatsApp JAVAFood"
                                aria-label="WhatsApp JAVAFood"
                                className="w-9 h-9 rounded-full bg-[#25D366] text-white flex items-center justify-center shadow-xs hover:scale-110 transition-transform"
                            >
                                <WhatsAppIcon size={17} />
                            </a>
                            <a
                                href="https://t.me/+6281575885658"
                                target="_blank"
                                rel="noopener noreferrer"
                                title="Telegram JavaFood (+62 815 7588 5658)"
                                aria-label="Telegram JavaFood"
                                className="w-9 h-9 rounded-full bg-[#0088cc] text-white flex items-center justify-center shadow-xs hover:scale-110 transition-transform"
                            >
                                <TelegramIcon size={17} />
                            </a>
                            <a
                                href="https://www.instagram.com/java_food_technopreunership?utm_source=qr&exln=MXJsdWs4dnIxMjI4YQ=="
                                target="_blank"
                                rel="noopener noreferrer"
                                title="Instagram @java_food_technopreunership"
                                aria-label="Instagram JavaFood"
                                className="w-9 h-9 rounded-full bg-linear-to-tr from-amber-500 via-pink-500 to-purple-600 text-white flex items-center justify-center shadow-xs hover:scale-110 transition-transform"
                            >
                                <InstagramIcon size={17} />
                            </a>
                            <a
                                href="https://www.threads.com/@javafood_technopreunership"
                                target="_blank"
                                rel="noopener noreferrer"
                                title="Threads @javafood_technopreunership"
                                aria-label="Threads JavaFood"
                                className="w-9 h-9 rounded-full bg-ink-900 text-white flex items-center justify-center shadow-xs hover:scale-110 transition-transform"
                            >
                                <ThreadsIcon size={16} />
                            </a>
                        </div>
                    </div>
                </div>

                {/* Subtle La Liste-Style Architectural Brand Wordmark + Bottom Copyright Bar */}
                <div className="mt-auto pt-6">
                    <div
                        aria-hidden="true"
                        className="select-none pointer-events-none text-center font-editorial font-normal tracking-tight text-ink-900/5 leading-none text-[clamp(3.2rem,11vw,8.5rem)] -mb-3 sm:-mb-5 overflow-hidden"
                    >
                        JAVAFood
                    </div>
                    <div className="pt-6 border-t border-ink-300/70 flex flex-col sm:flex-row items-center justify-between gap-4 relative z-10">
                        <p className="text-ink-500 text-xs text-center sm:text-left">
                            &copy; {new Date().getFullYear()} JAVAFood Culinary Guide. All rights reserved.
                        </p>

                        <button
                            type="button"
                            onClick={scrollToTop}
                            className="inline-flex items-center gap-1 px-4 py-2 rounded-full bg-ink-900 text-white hover:bg-primary text-xs font-bold transition-colors cursor-pointer"
                            aria-label="Kembali ke atas"
                        >
                            <span className="material-symbols-outlined text-[15px]">keyboard_arrow_up</span>
                            <span>Ke atas</span>
                        </button>
                    </div>
                </div>
            </div>
        </footer>
    );
}
