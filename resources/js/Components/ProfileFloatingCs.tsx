import React, { useEffect, useRef, useState } from 'react';
import { Link, router, useForm, usePage } from '@inertiajs/react';
import { WhatsAppIcon, TelegramIcon, ThreadsIcon, InstagramIcon } from '@/Components/BrandIcons';

interface SupportMsg {
    id: number;
    sender_type: 'user' | 'cs';
    topic?: string;
    message: string;
    created_at: string;
}

const QUICK_PILL_OPTIONS = [
    'Ingin tahu lebih banyak tentang JAVAFood',
    'Ingin tahu cara klaim bonus Buah Tangan',
    'Hubungkan ke Admin JAVAFood Support Team',
    'Mau lapor kendala atau tautkan warung',
];

/**
 * Floating Customer Service Box rendered EXCLUSIVELY on Profile routes (`/profile*`).
 * Adopts the clean Support Team popup layout (warm header, greeting bubble,
 * right-aligned rounded pill quick replies, and rounded pill input bar).
 */
export default function ProfileFloatingCs() {
    const { auth } = usePage<any>().props;
    const user = auth?.user;
    const isPaid = user?.subscription_tier === 'paid';
    const messages: SupportMsg[] = auth?.support_messages || [];
    const dailyUsed: number = auth?.daily_chat_used || 0;
    const remainingFree = Math.max(0, 3 - dailyUsed);

    const [isOpen, setIsOpen] = useState(() => {
        if (typeof window === 'undefined') return false;
        return window.location.hash === '#cs';
    });
    const [showChannelsMenu, setShowChannelsMenu] = useState(false);
    const chatScrollRef = useRef<HTMLDivElement>(null);

    const { data, setData, post, processing, reset, errors } = useForm({
        message: '',
        topic: 'Koordinasi CS Profil',
    });

    useEffect(() => {
        const checkHash = () => {
            if (window.location.hash === '#cs') {
                setIsOpen(true);
            }
        };
        const handleOpenEvent = () => {
            setIsOpen(true);
            setShowChannelsMenu(false);
        };
        checkHash();
        window.addEventListener('hashchange', checkHash);
        window.addEventListener('open-profile-cs', handleOpenEvent);
        return () => {
            window.removeEventListener('hashchange', checkHash);
            window.removeEventListener('open-profile-cs', handleOpenEvent);
        };
    }, []);

    useEffect(() => {
        if (isOpen && !showChannelsMenu && chatScrollRef.current) {
            chatScrollRef.current.scrollTop = chatScrollRef.current.scrollHeight;
        }
    }, [isOpen, showChannelsMenu, messages.length]);

    const handleSend = (e: React.FormEvent) => {
        e.preventDefault();
        if (!data.message.trim()) return;
        post('/support/messages', {
            preserveScroll: true,
            preserveState: true,
            onSuccess: () => reset('message'),
        });
    };

    const sendQuickOption = (optionText: string) => {
        if (!user) {
            router.get('/login');
            return;
        }
        router.post(
            '/support/messages',
            { message: optionText, topic: 'Pilihan Cepat CS' },
            { preserveScroll: true, preserveState: true }
        );
    };

    const nowTime = new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });

    return (
        <>
            {/* Floating Bottom-Right Trigger Button (Visible ONLY on Profile pages) */}
            {!isOpen && (
                <div className="fixed bottom-[84px] md:bottom-6 right-4 md:right-6 z-40">
                    <button
                        type="button"
                        onClick={() => setIsOpen(true)}
                        aria-label="Buka Customer Service JAVAFood"
                        className="group flex items-center gap-2.5 pl-4 pr-5 py-3 rounded-full text-white shadow-xl transition-all duration-300 hover:scale-105 active:scale-95 border border-white/25 cursor-pointer"
                        style={{
                            background: 'linear-gradient(135deg, #d97724 0%, var(--color-primary) 100%)',
                            boxShadow: '0 12px 28px -6px rgba(181, 71, 31, 0.48)',
                        }}
                    >
                        <span className="relative flex h-6 w-6 items-center justify-center">
                            <span className="material-symbols-outlined text-[22px]">forum</span>
                            <span className="absolute -top-0.5 -right-0.5 h-2.5 w-2.5 rounded-full bg-emerald-400 ring-2 ring-white" />
                        </span>
                        <div className="text-left">
                            <p className="text-xs font-extrabold leading-none">Support Team</p>
                            <p className="text-[10px] opacity-90 font-medium leading-tight mt-0.5">
                                {isPaid ? 'VIP Prioritas Aktif' : 'Chat CS JAVAFood'}
                            </p>
                        </div>
                    </button>
                </div>
            )}

            {/* Floating Chat Box (Reference: Support Team Popup) */}
            {isOpen && (
                <div className="fixed bottom-[80px] md:bottom-6 right-3 md:right-6 z-50 w-[calc(100vw-24px)] max-w-[385px] bg-white border border-ink-300/80 rounded-3xl shadow-[0_20px_50px_-12px_rgba(38,25,17,0.32)] overflow-hidden flex flex-col max-h-[78vh] animate-slideDown">
                    {/* Warm Orange/Terracotta Header */}
                    <div
                        className="px-4 py-3.5 text-white flex items-center justify-between shrink-0"
                        style={{
                            background: 'linear-gradient(135deg, #e0822d 0%, var(--color-primary) 100%)',
                        }}
                    >
                        <div className="flex items-center gap-3 min-w-0">
                            <div className="h-10 w-10 rounded-full bg-white/95 text-primary font-display font-black text-xs flex items-center justify-center shrink-0 shadow-xs">
                                JF
                            </div>
                            <div className="min-w-0">
                                <div className="flex items-center gap-1.5">
                                    <h3 className="font-display font-extrabold text-sm leading-tight truncate">
                                        Support Team
                                    </h3>
                                    {isPaid && (
                                        <span className="bg-amber-200 text-amber-950 text-[9px] font-extrabold uppercase px-2 py-0.5 rounded-full shrink-0">
                                            VIP
                                        </span>
                                    )}
                                </div>
                                <p className="text-[11px] text-white/90 truncate">
                                    JAVAFood {!isPaid && user ? `· Sisa ${remainingFree}/3 chat` : '· Online'}
                                </p>
                            </div>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                            <button
                                type="button"
                                onClick={() => setShowChannelsMenu((prev) => !prev)}
                                title={showChannelsMenu ? 'Kembali ke Chat' : 'Kontak WhatsApp / Telegram / Medsos'}
                                className="h-8 w-8 rounded-full hover:bg-white/20 flex items-center justify-center text-white transition-colors cursor-pointer"
                            >
                                <span className="material-symbols-outlined text-[19px]">
                                    {showChannelsMenu ? 'chat' : 'more_vert'}
                                </span>
                            </button>
                            <button
                                type="button"
                                onClick={() => setIsOpen(false)}
                                aria-label="Tutup Kotak CS"
                                className="h-8 w-8 rounded-full hover:bg-white/20 flex items-center justify-center text-white transition-colors cursor-pointer"
                            >
                                <span className="material-symbols-outlined text-[19px]">close</span>
                            </button>
                        </div>
                    </div>

                    {showChannelsMenu ? (
                        /* Secondary View: Direct Official Social Channels */
                        <div className="p-4 space-y-2.5 overflow-y-auto bg-surface">
                            <div className="flex items-center justify-between mb-1">
                                <p className="text-xs font-extrabold text-ink-900">Saluran Resmi JAVAFood</p>
                                <button
                                    type="button"
                                    onClick={() => setShowChannelsMenu(false)}
                                    className="text-[11px] font-bold text-primary hover:underline cursor-pointer"
                                >
                                    ← Kembali ke Chat
                                </button>
                            </div>
                            <a
                                href="https://whatsapp.com/channel/0029VbDtLar0QeamTbcJme1F"
                                target="_blank"
                                rel="noopener noreferrer"
                                className="flex items-center gap-3 p-3 rounded-2xl border border-ink-200 bg-white hover:border-[#25D366] transition-colors"
                            >
                                <span className="h-9 w-9 rounded-xl bg-[#25D366] text-white flex items-center justify-center shrink-0">
                                    <WhatsAppIcon size={18} />
                                </span>
                                <div className="min-w-0 flex-1">
                                    <p className="font-bold text-xs text-ink-900">Saluran WhatsApp</p>
                                    <p className="text-[11px] text-ink-500 truncate">Update promo &amp; kurasi</p>
                                </div>
                                <span className="material-symbols-outlined text-ink-400 text-base">north_east</span>
                            </a>
                            <a
                                href="https://t.me/+6281575885658"
                                target="_blank"
                                rel="noopener noreferrer"
                                className="flex items-center gap-3 p-3 rounded-2xl border border-ink-200 bg-white hover:border-[#0088cc] transition-colors"
                            >
                                <span className="h-9 w-9 rounded-xl bg-[#0088cc] text-white flex items-center justify-center shrink-0">
                                    <TelegramIcon size={18} />
                                </span>
                                <div className="min-w-0 flex-1">
                                    <p className="font-bold text-xs text-ink-900">Telegram JavaFood</p>
                                    <p className="text-[11px] text-ink-500 truncate">+62 815-7588-5658</p>
                                </div>
                                <span className="material-symbols-outlined text-ink-400 text-base">north_east</span>
                            </a>
                            <a
                                href="https://www.instagram.com/java_food_technopreunership?utm_source=qr&exln=MXJsdWs4dnIxMjI4YQ=="
                                target="_blank"
                                rel="noopener noreferrer"
                                className="flex items-center gap-3 p-3 rounded-2xl border border-ink-200 bg-white hover:border-pink-500 transition-colors"
                            >
                                <span className="h-9 w-9 rounded-xl bg-gradient-to-tr from-amber-500 via-pink-500 to-purple-600 text-white flex items-center justify-center shrink-0">
                                    <InstagramIcon size={17} />
                                </span>
                                <div className="min-w-0 flex-1">
                                    <p className="font-bold text-xs text-ink-900">Instagram Resmi</p>
                                    <p className="text-[11px] text-ink-500 truncate">@java_food_technopreunership</p>
                                </div>
                                <span className="material-symbols-outlined text-ink-400 text-base">north_east</span>
                            </a>
                            <a
                                href="https://www.threads.com/@javafood_technopreunership"
                                target="_blank"
                                rel="noopener noreferrer"
                                className="flex items-center gap-3 p-3 rounded-2xl border border-ink-200 bg-white hover:border-ink-900 transition-colors"
                            >
                                <span className="h-9 w-9 rounded-xl bg-ink-900 text-white flex items-center justify-center shrink-0">
                                    <ThreadsIcon size={16} />
                                </span>
                                <div className="min-w-0 flex-1">
                                    <p className="font-bold text-xs text-ink-900">Threads Resmi</p>
                                    <p className="text-[11px] text-ink-500 truncate">@javafood_technopreunership</p>
                                </div>
                                <span className="material-symbols-outlined text-ink-400 text-base">north_east</span>
                            </a>
                        </div>
                    ) : (
                        /* Primary View: Clean Conversational Chat + Right-Aligned Quick Pill Options */
                        <>
                            <div
                                ref={chatScrollRef}
                                className="flex-1 overflow-y-auto px-4 py-3.5 space-y-3 min-h-[280px] max-h-[370px] bg-white"
                            >
                                <p className="text-[11px] text-ink-400 font-semibold text-center">{nowTime}</p>

                                {/* Friendly Support Greeting Bubble */}
                                <div>
                                    <p className="text-[11px] text-ink-500 font-medium ml-10 mb-1">
                                        JAVAFood Support Team
                                    </p>
                                    <div className="flex items-end gap-2">
                                        <div className="w-8 h-8 rounded-xl bg-sky-100 text-sky-900 flex items-center justify-center shrink-0 font-black text-xs">
                                            •‿•
                                        </div>
                                        <div className="bg-zinc-100 text-ink-900 rounded-2xl rounded-bl-sm px-3.5 py-2.5 text-xs leading-relaxed max-w-[82%]">
                                            Hai, selamat datang! Apa yang bisa kami bantu hari ini? 😊
                                        </div>
                                    </div>
                                </div>

                                {/* Right-Aligned Outlined Pill Quick Replies (Matches Reference Screenshot) */}
                                <div className="flex flex-col items-end gap-2 pt-1">
                                    {QUICK_PILL_OPTIONS.map((opt) => (
                                        <button
                                            key={opt}
                                            type="button"
                                            disabled={Boolean(user) && !isPaid && remainingFree <= 0}
                                            onClick={() => sendQuickOption(opt)}
                                            className="max-w-[88%] text-left px-4 py-2 rounded-full border border-[#d97724]/55 bg-white hover:bg-amber-50/70 text-[#c25e14] font-semibold text-xs leading-snug transition-colors disabled:opacity-45 cursor-pointer"
                                        >
                                            {opt}
                                        </button>
                                    ))}
                                </div>

                                {/* Actual Database Conversation History */}
                                {messages.map((m) => {
                                    const isUser = m.sender_type === 'user';
                                    const isHumanAdmin = m.topic === 'Balasan Kurator / Admin';
                                    return (
                                        <div
                                            key={m.id}
                                            className={`flex items-end gap-2 ${isUser ? 'justify-end' : 'justify-start'}`}
                                        >
                                            {!isUser && (
                                                <div className="w-7 h-7 rounded-xl bg-primary/12 text-primary flex items-center justify-center shrink-0">
                                                    <span className="material-symbols-outlined text-[15px]">
                                                        {isHumanAdmin ? 'verified_user' : 'support_agent'}
                                                    </span>
                                                </div>
                                            )}
                                            <div
                                                className={`rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed max-w-[82%] ${
                                                    isUser
                                                        ? 'bg-primary text-white rounded-br-sm'
                                                        : isHumanAdmin
                                                        ? 'bg-emerald-50 border border-emerald-300 text-ink-900 rounded-bl-sm'
                                                        : 'bg-zinc-100 text-ink-900 rounded-bl-sm'
                                                }`}
                                            >
                                                {!isUser && isHumanAdmin && (
                                                    <p className="font-extrabold text-[10.5px] text-emerald-800 mb-0.5">
                                                        ✓ Admin Support Team
                                                    </p>
                                                )}
                                                <p>{m.message}</p>
                                            </div>
                                        </div>
                                    );
                                })}

                                {(errors as any).chat_limit && (
                                    <div className="p-3 rounded-2xl bg-amber-50 border border-amber-300 text-[11px] text-amber-950">
                                        <p className="font-bold mb-0.5">Kuota Chat Gratis Harian Habis</p>
                                        <p>{(errors as any).chat_limit}</p>
                                    </div>
                                )}
                            </div>

                            {/* Bottom Rounded Pill Input Bar */}
                            <div className="p-3 bg-white border-t border-ink-100">
                                {user ? (
                                    <form
                                        onSubmit={handleSend}
                                        className="flex items-center gap-2 rounded-full border-2 border-[#d97724]/55 focus-within:border-primary px-3.5 py-1.5 bg-white transition-colors"
                                    >
                                        <button
                                            type="button"
                                            onClick={() => setShowChannelsMenu(true)}
                                            title="Kanal Kontak Lainnya"
                                            className="text-ink-500 hover:text-primary flex items-center justify-center shrink-0 cursor-pointer"
                                        >
                                            <span className="material-symbols-outlined text-[19px]">attach_file</span>
                                        </button>
                                        <input
                                            type="text"
                                            value={data.message}
                                            onChange={(e) => setData('message', e.target.value)}
                                            disabled={!isPaid && remainingFree <= 0}
                                            placeholder={
                                                isPaid || remainingFree > 0
                                                    ? 'Ketik pesan'
                                                    : 'Upgrade paket untuk lanjut chat...'
                                            }
                                            className="flex-1 bg-transparent text-xs text-ink-900 placeholder:text-ink-400 outline-none py-1 disabled:opacity-50"
                                        />
                                        <button
                                            type="submit"
                                            disabled={processing || !data.message.trim() || (!isPaid && remainingFree <= 0)}
                                            aria-label="Kirim pesan"
                                            className="w-7 h-7 rounded-full bg-primary text-white flex items-center justify-center hover:bg-primary-600 disabled:opacity-35 shrink-0 cursor-pointer transition-colors"
                                        >
                                            <span className="material-symbols-outlined text-[15px]">send</span>
                                        </button>
                                    </form>
                                ) : (
                                    <Link
                                        href="/login"
                                        className="block w-full py-2.5 rounded-full bg-primary text-white font-bold text-xs text-center hover:bg-primary/90"
                                    >
                                        Login untuk Mulai Chat CS
                                    </Link>
                                )}
                            </div>
                        </>
                    )}
                </div>
            )}
        </>
    );
}
