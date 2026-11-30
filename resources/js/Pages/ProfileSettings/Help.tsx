import React, { useState } from 'react';
import { Head, Link } from '@inertiajs/react';
import AppLayout from '@/Layouts/AppLayout';

const FAQS = [
    {
        q: 'Apa perbedaan akun Gratis dan Member Berbayar di JAVAFood?',
        a: 'Pengguna Gratis bebas menjelajah seluruh peta kuliner Jawa, menyimpan favorit, menulis ulasan, serta mengirim hingga 3 pesan CS per hari. Member Berbayar mendapatkan kuota Live Chat CS 24/7 tanpa batas, panduan optimasi SEO warung, lencana member, serta klaim bonus Buah Tangan khas daerah.',
    },
    {
        q: 'Bagaimana cara memesan makanan dari tempat yang ada di JAVAFood?',
        a: 'JAVAFood adalah direktori kurasi independen tanpa mark-up harga. Untuk memesan atau reservasi meja, Anda bisa langsung menghubungi nomor WhatsApp warung terkait di halaman detail tempat makan atau memesan lewat layanan pesan-antar pihak ketiga.',
    },
    {
        q: 'Bagaimana jika saya pemilik warung dan ingin mengelola halaman toko saya?',
        a: 'Daftar atau ubah peran akun menjadi Mitra Warung (Merchant), lalu hubungi Support Team lewat tombol di pojok kanan bawah agar Admin menautkan warung Anda ke Studio Merchant.',
    },
];

export default function Help() {
    const [openIdx, setOpenIdx] = useState<number | null>(0);

    return (
        <>
            <Head title="FAQ & Bantuan JAVAFood" />

            <div className="max-w-3xl w-full mx-auto px-5 py-8 space-y-6">
                <div className="flex items-center justify-between gap-3">
                    <Link
                        href="/profile"
                        prefetch
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border border-ink-300 bg-surface text-xs font-bold text-ink-700 hover:border-primary hover:text-primary transition-colors"
                    >
                        <span className="material-symbols-outlined text-[16px]">arrow_back</span>
                        <span>Kembali ke Profil</span>
                    </Link>
                </div>

                <div>
                    <span className="text-[11px] font-extrabold uppercase tracking-wider text-primary">
                        Panduan Singkat
                    </span>
                    <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-ink-900 mt-1">
                        Pertanyaan Umum (FAQ) JAVAFood
                    </h1>
                    <p className="text-xs sm:text-sm text-ink-600 mt-1.5 leading-relaxed">
                        Butuh bantuan langsung? Klik tombol <strong>Support Team</strong> di pojok kanan bawah kapan saja selama berada di halaman Profil.
                    </p>
                </div>

                <div className="space-y-3">
                    {FAQS.map((item, idx) => {
                        const isOpen = openIdx === idx;
                        return (
                            <div key={idx} className="rounded-2xl border border-ink-300 bg-surface overflow-hidden">
                                <button
                                    type="button"
                                    onClick={() => setOpenIdx(isOpen ? null : idx)}
                                    className="w-full px-5 py-4 flex items-center justify-between gap-3 text-left font-bold text-xs sm:text-sm text-ink-900 hover:bg-background-light/50 cursor-pointer"
                                >
                                    <span>{item.q}</span>
                                    <span className="material-symbols-outlined text-[18px] text-ink-500 shrink-0">
                                        {isOpen ? 'expand_less' : 'expand_more'}
                                    </span>
                                </button>
                                {isOpen && (
                                    <div className="px-5 pb-4 text-xs sm:text-sm text-ink-600 leading-relaxed border-t border-ink-200/70 pt-3">
                                        {item.a}
                                    </div>
                                )}
                            </div>
                        );
                    })}
                </div>
            </div>
        </>
    );
}

Help.layout = (page: React.ReactNode) => <AppLayout activeTab="profile" showFooter={false}>{page}</AppLayout>;
