import React from 'react';
import { Head, Link, useForm, usePage } from '@inertiajs/react';
import AppLayout from '@/Layouts/AppLayout';

export default function Security() {
    const { auth, flash } = usePage<{
        auth?: { user?: { has_password?: boolean; is_google_connected?: boolean; email?: string } };
        flash?: { success?: string };
    }>().props;
    const hasPassword = auth?.user?.has_password ?? true;
    const isGoogleConnected = auth?.user?.is_google_connected ?? false;

    const { data, setData, put, processing, errors, recentlySuccessful, reset } = useForm({
        current_password: '',
        password: '',
        password_confirmation: '',
    });

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        put('/profile/password', {
            preserveScroll: true,
            onSuccess: () => reset(),
        });
    };

    return (
        <>
            <Head title="Keamanan" />
            <div className="flex-1 max-w-2xl w-full mx-auto px-6 py-8 space-y-6">
                <div className="flex items-center gap-4">
                    <Link href="/profile" className="w-10 h-10 rounded-full border border-ink-300 flex items-center justify-center hover:bg-ink-100 transition-colors">
                        <span className="material-symbols-outlined text-ink-500">arrow_back</span>
                    </Link>
                    <h1 className="font-display text-2xl font-bold text-ink-900">Keamanan</h1>
                </div>

                {isGoogleConnected && (
                    <div className="bg-emerald-50/80 border border-emerald-200 rounded-2xl p-4 flex items-center gap-3.5">
                        <div className="w-10 h-10 rounded-xl bg-white border border-emerald-200 flex items-center justify-center shrink-0">
                            <span className="material-symbols-outlined text-emerald-600">verified_user</span>
                        </div>
                        <div className="text-xs sm:text-sm">
                            <p className="font-bold text-emerald-950">Akun Terhubung dengan Google</p>
                            <p className="text-emerald-800 mt-0.5">
                                Anda dapat masuk sekali klik menggunakan akun Google ({auth?.user?.email}).
                            </p>
                        </div>
                    </div>
                )}

                <div className="bg-surface rounded-3xl border border-ink-300 p-6 md:p-8 shadow-sm">
                    <div className="mb-6 flex items-center gap-4">
                        <div className="w-12 h-12 rounded-xl bg-chip flex items-center justify-center">
                            <span className="material-symbols-outlined text-primary">lock</span>
                        </div>
                        <div>
                            <h2 className="font-display text-lg font-bold text-ink-900">
                                {hasPassword ? 'Ubah Password' : 'Buat Kata Sandi Lokal'}
                            </h2>
                            <p className="text-sm text-ink-500">
                                {hasPassword
                                    ? 'Pastikan akun Anda menggunakan sandi yang kuat.'
                                    : 'Akun Anda dibuat melalui Google. Buat kata sandi agar Anda juga bisa masuk memakai email dan password.'}
                            </p>
                        </div>
                    </div>

                    {(recentlySuccessful || flash?.success) && (
                        <div className="mb-6 p-4 rounded-xl bg-green-50 text-green-700 text-sm font-bold flex items-center gap-2">
                            <span className="material-symbols-outlined">check_circle</span>
                            {flash?.success || 'Password berhasil diperbarui!'}
                        </div>
                    )}

                    <form onSubmit={submit} className="space-y-5">
                        {hasPassword && (
                            <div>
                                <label className="block text-sm font-bold text-ink-700 mb-2">Password Saat Ini</label>
                                <input
                                    type="password"
                                    value={data.current_password}
                                    onChange={e => setData('current_password', e.target.value)}
                                    className="w-full px-4 py-3 rounded-xl border border-ink-300 focus:border-primary focus:ring-1 focus:ring-primary outline-none transition-all"
                                />
                                {errors.current_password && <p className="mt-2 text-sm text-red-500">{errors.current_password}</p>}
                            </div>
                        )}

                        <div>
                            <label className="block text-sm font-bold text-ink-700 mb-2">Password Baru</label>
                            <input
                                type="password"
                                value={data.password}
                                onChange={e => setData('password', e.target.value)}
                                className="w-full px-4 py-3 rounded-xl border border-ink-300 focus:border-primary focus:ring-1 focus:ring-primary outline-none transition-all"
                            />
                            {errors.password && <p className="mt-2 text-sm text-red-500">{errors.password}</p>}
                        </div>

                        <div>
                            <label className="block text-sm font-bold text-ink-700 mb-2">Konfirmasi Password Baru</label>
                            <input
                                type="password"
                                value={data.password_confirmation}
                                onChange={e => setData('password_confirmation', e.target.value)}
                                className="w-full px-4 py-3 rounded-xl border border-ink-300 focus:border-primary focus:ring-1 focus:ring-primary outline-none transition-all"
                            />
                        </div>

                        <div className="pt-4">
                            <button
                                type="submit"
                                disabled={processing}
                                className="w-full md:w-auto px-8 py-3 bg-ink-900 text-white font-bold rounded-xl hover:bg-ink-800 transition-all active:scale-95 disabled:opacity-50"
                            >
                                {processing ? 'Menyimpan...' : hasPassword ? 'Perbarui Password' : 'Simpan Kata Sandi'}
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        </>
    );
}

Security.layout = (page: React.ReactNode) => <AppLayout activeTab="profile" showFooter={false}>{page}</AppLayout>;
