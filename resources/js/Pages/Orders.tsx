import React from 'react';
import { Head, Link, usePage } from '@inertiajs/react';
import AppLayout from '@/Layouts/AppLayout';

export default function Orders() {
    const { auth } = usePage<any>().props;

    return (
        <>
            <Head title="Orders" />

            <div className="flex-1 flex flex-col w-full max-w-4xl mx-auto px-6 py-6 pb-20">
                <div className="flex items-center justify-between mb-4">
                    <Link
                        href="/"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-ink-300 hover:border-primary text-ink-700 hover:text-primary font-bold text-xs bg-surface shadow-sm transition-all hover:scale-105 active:scale-95"
                    >
                        <span className="material-symbols-outlined text-[18px]">arrow_back</span>
                        <span>Kembali</span>
                    </Link>
                    <Link
                        href="/"
                        className="w-9 h-9 rounded-full border border-ink-300 flex items-center justify-center hover:bg-ink-100 text-ink-500 hover:text-ink-900 transition-colors shadow-sm"
                        aria-label="Tutup"
                        title="Tutup & ke Beranda"
                    >
                        <span className="material-symbols-outlined text-[18px]">close</span>
                    </Link>
                </div>

                <div className="flex-1 flex flex-col items-center justify-center py-12">
                    {/* Hero illustration */}
                    <div
                        className="w-28 h-28 rounded-3xl flex items-center justify-center mb-8"
                        style={{
                            background: 'linear-gradient(135deg, color-mix(in srgb, var(--color-primary) 12%, transparent) 0%, color-mix(in srgb, var(--color-primary-300) 8%, transparent) 100%)',
                        }}
                    >
                    <span
                        className="material-symbols-outlined fill-icon"
                        style={{ fontSize: '56px', color: 'var(--color-primary)' }}
                    >
                        receipt_long
                    </span>
                </div>

                <h2
                    className="font-display text-2xl font-semibold text-ink-900 mb-2 text-center"
                    style={{ letterSpacing: '-0.02em' }}
                >
                    Riwayat Pesanan
                </h2>

                {auth?.user ? (
                    <>
                        <p className="text-ink-500 text-center max-w-sm mb-8 leading-relaxed">
                            Belum ada pesanan. Temukan kuliner favorit dan buat pesanan pertamamu!
                        </p>
                        <Link
                            href="/"
                            className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl font-bold text-sm text-white transition-all duration-300 hover:shadow-xl active:scale-95"
                            style={{
                                background: 'linear-gradient(135deg, var(--color-primary-500) 0%, var(--color-primary-300) 100%)',
                                boxShadow: '0 4px 20px color-mix(in srgb, var(--color-primary) 30%, transparent)',
                            }}
                        >
                            <span className="material-symbols-outlined" style={{ fontSize: '20px' }}>explore</span>
                            Jelajahi Kuliner
                        </Link>
                    </>
                ) : (
                    <>
                        <p className="text-ink-500 text-center max-w-sm mb-8 leading-relaxed">
                            Login untuk melihat riwayat pesanan dan melacak order terbaru kamu.
                        </p>
                        <Link
                            href="/login"
                            className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl font-bold text-sm text-white transition-all duration-300 hover:shadow-xl active:scale-95"
                            style={{
                                background: 'linear-gradient(135deg, var(--color-primary-500) 0%, var(--color-primary-300) 100%)',
                                boxShadow: '0 4px 20px color-mix(in srgb, var(--color-primary) 30%, transparent)',
                            }}
                        >
                            <span className="material-symbols-outlined" style={{ fontSize: '20px' }}>login</span>
                            Login Sekarang
                        </Link>
                    </>
                )}
                </div>
            </div>
        </>
    );
}

Orders.layout = (page: React.ReactNode) => <AppLayout activeTab="orders" showFooter={false}>{page}</AppLayout>;

