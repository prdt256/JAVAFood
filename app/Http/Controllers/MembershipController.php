<?php

namespace App\Http\Controllers;

use App\Models\CulinarySpot;
use App\Models\SupportMessage;
use App\Models\Transaction;
use App\Support\ActivityLogger;
use App\Support\CatalogCache;
use App\Support\MembershipPlanCatalog;
use App\Support\MidtransGatewayService;
use App\Support\PanelNotifier;
use App\Support\TransactionApprovalService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Inertia\Inertia;

class MembershipController extends Controller
{
    /**
     * Render the role-aware Membership page (`user`, `merchant`, `admin`, or `guest`).
     */
    public function index(Request $request)
    {
        $user = $request->user();
        $daysRemaining = 0;
        if ($user && $user->subscription_expires_at && $user->subscription_tier === 'paid') {
            $daysRemaining = max(1, (int) ceil(now()->diffInDays($user->subscription_expires_at, false)));
        }

        // Compact plain-array catalog for Bill Estimator & Spot Comparison (Database Cache safe!)
        $catalogSpots = CatalogCache::remember('membership:catalog_spots', 1800, function () {
            return CulinarySpot::query()
                ->select(['id', 'category_id', 'name', 'address', 'price', 'is_promoted', 'gallery_urls', 'menu_items'])
                ->with(['category:id,name', 'tags:id,name', 'media'])
                ->withRatingStats()
                ->approved()
                ->active()
                ->orderByDesc('is_promoted')
                ->orderBy('id')
                ->limit(120)
                ->get()
                ->map(function (CulinarySpot $spot) {
                    $firstMedia = $spot->media->first();
                    $menuItems = is_array($spot->menu_items)
                        ? collect($spot->menu_items)
                            ->filter(fn ($m) => is_array($m) && ! empty($m['name']))
                            ->map(fn ($m) => [
                                'name' => (string) $m['name'],
                                'price' => (float) ($m['price'] ?? $spot->price),
                                'badge' => isset($m['badge']) ? (string) $m['badge'] : null,
                            ])
                            ->values()
                            ->all()
                        : [];

                    return [
                        'id' => $spot->id,
                        'name' => $spot->name,
                        'address' => $spot->address ?: 'Pulau Jawa',
                        'price' => (float) $spot->price,
                        'is_promoted' => (bool) $spot->is_promoted,
                        'category' => $spot->category?->name ?: 'Kuliner Jawa',
                        'tags' => $spot->tags->pluck('name')->take(4)->values()->all(),
                        'average_rating' => $spot->average_rating ?: 4.8,
                        'review_count' => $spot->review_count ?? 0,
                        'imageUrl' => $firstMedia ? $firstMedia->getUrl() : ($spot->gallery_urls[0] ?? null),
                        'menu_items' => $menuItems,
                    ];
                })
                ->values()
                ->all();
        });

        $normalizedPlan = $user
            ? MembershipPlanCatalog::normalizePlanForRole($user->subscription_plan, $user->role ?? 'user')
            : null;

        return Inertia::render('Membership', [
            'userTier' => $user ? ($user->subscription_tier ?? 'free') : 'free',
            'userPlan' => $normalizedPlan,
            'streakMonths' => $user ? ($user->subscription_streak_months ?? 0) : 0,
            'expiresAt' => $user?->subscription_expires_at?->format('d M Y'),
            'daysRemaining' => $daysRemaining,
            'claims' => $user ? ($user->buah_tangan_claims ?? []) : [],
            'catalogSpots' => $catalogSpots,
            'merchantSpots' => self::merchantSpotsForSeo($user),
        ]);
    }

    /**
     * Build compact real shop data for the Merchant SEO Score Calculator.
     */
    public static function merchantSpotsForSeo($user): array
    {
        if (! $user || ! in_array($user->role ?? 'user', ['merchant', 'admin'], true)) {
            return [];
        }

        return CulinarySpot::query()
            ->where('owner_id', $user->id)
            ->select(['id', 'name', 'address', 'description', 'menu_items', 'contact_phone', 'social_links', 'status'])
            ->withCount([
                'reviews as replied_reviews_count' => fn ($q) => $q->whereNotNull('owner_reply')->where('owner_reply', '!=', ''),
            ])
            ->orderBy('id')
            ->get()
            ->map(function (CulinarySpot $spot) {
                $menuCount = is_array($spot->menu_items)
                    ? count(array_filter($spot->menu_items, fn ($m) => is_array($m) && ! empty(trim((string) ($m['name'] ?? '')))))
                    : 0;

                return [
                    'id' => $spot->id,
                    'name' => (string) $spot->name,
                    'address' => (string) ($spot->address ?? ''),
                    'description' => (string) ($spot->description ?? ''),
                    'menu_count' => $menuCount,
                    'has_wa' => ! empty($spot->contact_phone) || ! empty($spot->social_links['whatsapp'] ?? null),
                    'has_replied_reviews' => ($spot->replied_reviews_count ?? 0) > 0,
                    'status' => (string) $spot->status,
                ];
            })
            ->values()
            ->all();
    }

    /**
     * Submit a Membership plan request for Admin approval (or switch back to Free Tier).
     */
    public function subscribe(Request $request)
    {
        $user = $request->user();
        $role = $user->role ?? 'user';

        $validated = $request->validate([
            'plan' => [
                'required',
                'string',
                'in:free,' . implode(',', MembershipPlanCatalog::allPaidKeys()),
            ],
            'payment_method' => ['nullable', 'string', 'max:60'],
            'sender_note' => ['nullable', 'string', 'max:180'],
            'is_extension' => ['nullable', 'boolean'],
        ]);

        $plan = $validated['plan'];

        if (! MembershipPlanCatalog::canSubscribe($role, $plan)) {
            abort(
                403,
                $role === 'merchant'
                    ? 'Paket Penikmat Kuliner tidak tersedia untuk akun Mitra Warung.'
                    : 'Paket Mitra Warung tidak tersedia untuk akun Penikmat Kuliner.'
            );
        }

        $paymentMethod = $validated['payment_method'] ?? 'QRIS Manual JAVAFood';

        if ($plan === 'free') {
            $user->update([
                'subscription_tier' => 'free',
                'subscription_plan' => null,
                'subscription_expires_at' => null,
                'subscription_streak_months' => 0,
            ]);

            $this->createUserNotification($user->id, [
                'category' => 'status',
                'title' => 'Status Membership Diubah ke Paket Gratis',
                'message' => 'Langganan berbayar telah dihentikan dan akun Anda kembali menggunakan Paket Gratis.',
                'invoice_id' => null,
                'plan_name' => 'Paket Gratis',
                'amount' => 'Rp 0',
                'payment_method' => '-',
                'expires_at' => '-',
            ]);

            return redirect()->back()->with('success', 'Status akun berhasil diubah ke Paket Gratis.');
        }

        $planMeta = MembershipPlanCatalog::meta($plan);

        $isExtension = !empty($validated['is_extension']) && $user->subscription_plan === $plan && $user->subscription_tier === 'paid';

        // Cancel any older superseded pending membership request for this user so the queue stays clean
        Transaction::where('user_id', $user->id)
            ->where('type', 'membership')
            ->where('status', 'pending')
            ->update([
                'status' => 'rejected',
                'rejected_at' => now(),
                'admin_note' => 'Digantikan oleh pengajuan paket membership terbaru.',
            ]);

        $transaction = Transaction::create([
            'user_id' => $user->id,
            'spot_id' => null,
            'type' => 'membership',
            'package_key' => $plan,
            'package_name' => $planMeta['name'],
            'duration_months' => $planMeta['months'],
            'is_extension' => $isExtension,
            'order_id' => 'JF-MBR-' . strtoupper(Str::random(8)),
            'status' => 'pending',
            'amount' => $planMeta['amount'],
            'payment_method' => $paymentMethod,
            'sender_note' => $validated['sender_note'] ?? null,
        ]);

        // If the requester is already an Admin choosing direct admin activation, approve immediately
        if ($user->role === 'admin' && $paymentMethod === 'Aktivasi Admin') {
            TransactionApprovalService::approve($transaction, $user, 'Diaktifkan langsung oleh Admin.');

            return redirect()->back()->with(
                'success',
                "{$planMeta['name']} berhasil diaktifkan langsung oleh Admin ({$transaction->order_id})."
            );
        }

        if ($paymentMethod === 'Midtrans Snap') {
            if (! MidtransGatewayService::isConfigured()) {
                $transaction->delete();

                return response()->json([
                    'success' => false,
                    'message' => 'Midtrans belum dikonfigurasi di server. Silakan gunakan Jalur Darurat (Manual Admin).',
                ], 422);
            }

            $snapToken = MidtransGatewayService::createSnapToken(
                $transaction,
                $user,
                $planMeta['name'],
                $role === 'merchant' ? url('/merchant/membership') : url('/membership')
            );

            if (! $snapToken) {
                $transaction->delete();

                return response()->json([
                    'success' => false,
                    'message' => 'Gagal menghubungi Midtrans Snap. Silakan coba lagi atau gunakan Jalur Darurat (Manual Admin).',
                ], 502);
            }

            ActivityLogger::record(
                $user,
                'membership',
                'membership.snap_created',
                "Memulai pembayaran Midtrans {$planMeta['name']}",
                "Order ID {$transaction->order_id} · {$planMeta['price']}.",
                $user->id,
                'Transaction',
                $transaction->id
            );

            return response()->json([
                'success' => true,
                'snap_token' => $snapToken,
                'client_key' => MidtransGatewayService::clientKey(),
                'snap_js_url' => MidtransGatewayService::snapJsUrl(),
                'order_id' => $transaction->order_id,
            ]);
        }

        $this->createUserNotification($user->id, [
            'category' => 'payment_pending',
            'title' => "Menunggu Persetujuan Admin — {$planMeta['name']}",
            'message' => "Pengajuan {$planMeta['name']} sebesar {$planMeta['price']} via {$paymentMethod} ({$transaction->order_id}) telah diterima dan sedang menunggu persetujuan Admin JAVAFood.",
            'invoice_id' => $transaction->order_id,
            'plan_name' => $planMeta['name'],
            'amount' => $planMeta['price'],
            'payment_method' => $paymentMethod,
            'expires_at' => 'Menunggu Verifikasi Admin',
        ]);

        ActivityLogger::record(
            $user,
            'membership',
            'membership.requested',
            "Mengajukan paket {$planMeta['name']}",
            "Order ID {$transaction->order_id} · {$planMeta['price']} via {$paymentMethod}.",
            $user->id,
            'Transaction',
            $transaction->id
        );

        PanelNotifier::notifyAdmins([
            'category' => 'payment_pending',
            'title' => "Pembayaran Membership Masuk — {$planMeta['name']}",
            'message' => "{$user->name} mengajukan {$planMeta['name']} ({$planMeta['price']}, {$transaction->order_id}).",
            'action_url' => '/admin/dashboard?tab=transactions',
        ], $user->id);

        return redirect()->back()->with(
            'success',
            "Pengajuan {$planMeta['name']} ({$transaction->order_id}) berhasil dikirim! Paket akan aktif otomatis segera setelah disetujui Admin."
        );
    }

    /**
     * Claim a "Buah Tangan" loyalty reward (Merchant active members & Admin only).
     */
    public function claimBuahTangan(Request $request)
    {
        $user = $request->user();
        $isAdmin = ($user->role ?? 'user') === 'admin';
        $isMerchant = ($user->role ?? 'user') === 'merchant';

        if (! $isAdmin && ! $isMerchant) {
            abort(403, 'Klaim Buah Tangan khusus untuk Mitra Warung aktif dan Admin.');
        }

        if (! $isAdmin && ($user->subscription_tier ?? 'free') !== 'paid') {
            return redirect()->back()->withErrors([
                'claim' => 'Klaim Buah Tangan hanya tersedia untuk Mitra Warung dengan member aktif.',
            ]);
        }

        $validated = $request->validate([
            'item_id' => ['required', 'string'],
            'item_name' => ['required', 'string', 'max:255'],
            'recipient_name' => ['required', 'string', 'max:255'],
            'phone' => ['required', 'string', 'max:30'],
            'address' => ['required', 'string', 'max:500'],
            'delivery_method' => ['required', 'string', 'in:delivery,pickup'],
        ]);

        $claimCode = 'BT-' . strtoupper(substr(md5(uniqid()), 0, 6));

        $claims = $user->buah_tangan_claims ?? [];
        $claims[] = [
            'id' => $claimCode,
            'item_id' => $validated['item_id'],
            'item_name' => $validated['item_name'],
            'recipient_name' => $validated['recipient_name'],
            'phone' => $validated['phone'],
            'address' => $validated['address'],
            'delivery_method' => $validated['delivery_method'],
            'status' => 'Diproses',
            'claimed_at' => now()->format('d M Y H:i'),
        ];

        $user->update([
            'buah_tangan_claims' => $claims,
        ]);

        $this->createUserNotification($user->id, [
            'category' => 'buah_tangan',
            'title' => "Tanda Terima Klaim Buah Tangan ({$claimCode})",
            'message' => "Klaim '{$validated['item_name']}' atas nama {$validated['recipient_name']} sedang diproses untuk " . ($validated['delivery_method'] === 'delivery' ? 'dikirim ke alamat tujuan.' : 'diambil di mitra.'),
            'invoice_id' => $claimCode,
            'plan_name' => $validated['item_name'],
            'amount' => 'Gratis (Benefit Member)',
            'payment_method' => $validated['delivery_method'] === 'delivery' ? 'Pengiriman Kurir' : 'Ambil di Mitra',
            'expires_at' => now()->format('d M Y'),
        ]);

        return redirect()->back()->with('success', "Buah Tangan '{$validated['item_name']}' berhasil diklaim! Bukti klaim ({$claimCode}) masuk ke Notifikasi.");
    }

    /**
     * Mark all notifications as read for the authenticated user.
     */
    public function markNotificationsRead(Request $request)
    {
        $user = $request->user();

        DB::table('notifications')
            ->where('notifiable_type', 'App\\Models\\User')
            ->where('notifiable_id', $user->id)
            ->whereNull('read_at')
            ->update(['read_at' => now()]);

        return redirect()->back();
    }

    /**
     * Send message to Customer Service.
     */
    public function sendMessage(Request $request)
    {
        $user = $request->user();

        $validated = $request->validate([
            'message' => ['required', 'string', 'max:1000'],
            'topic' => ['nullable', 'string', 'max:100'],
        ]);

        $isAdmin = ($user->role ?? 'user') === 'admin';
        $isMerchant = ($user->role ?? 'user') === 'merchant';
        $isPaid = ($user->subscription_tier ?? 'free') === 'paid';
        $isEffectivePaid = $isPaid || $isAdmin;

        if (($validated['topic'] ?? '') === 'Audit Toko VIP Sultan') {
            if (! $isAdmin && ! $isMerchant) {
                abort(403, 'Audit Toko VIP Sultan hanya tersedia untuk Mitra Warung paket Sultan dan Admin.');
            }
            if (! $isAdmin && (! $isPaid || $user->subscription_plan !== 'sultan_yearly')) {
                abort(403, 'Audit Toko VIP Sultan memerlukan Paket Sultan aktif.');
            }
        }

        if (! $isEffectivePaid) {
            $todayCount = SupportMessage::where('user_id', $user->id)
                ->where('sender_type', 'user')
                ->whereDate('created_at', today())
                ->count();

            if ($todayCount >= 3) {
                return redirect()->back()->withErrors([
                    'chat_limit' => 'Kuota chat harian Paket Gratis (3 pesan/hari) sudah habis. Silakan pilih paket Membership untuk chat tanpa batas.',
                ]);
            }
        }

        SupportMessage::create([
            'user_id' => $user->id,
            'sender_type' => 'user',
            'topic' => $validated['topic'] ?? 'Umum',
            'message' => $validated['message'],
        ]);

        PanelNotifier::notifyAdmins([
            'category' => 'support_reply',
            'title' => "Pesan CS Baru — {$user->name}",
            'message' => Str::limit($validated['message'], 120),
            'action_url' => '/admin/dashboard?tab=support',
        ], $user->id);

        $replyText = $this->generateSmartReply($validated['message'], $user->name, $isEffectivePaid, $user->role ?? 'user');

        SupportMessage::create([
            'user_id' => $user->id,
            'sender_type' => 'cs',
            'topic' => 'Asisten Otomatis',
            'message' => $replyText,
        ]);

        if (($validated['topic'] ?? '') === 'Audit Toko VIP Sultan') {
            $auditCode = 'VIP-AUD-' . strtoupper(substr(md5(uniqid()), 0, 6));
            $this->createUserNotification($user->id, [
                'category' => 'vip_audit',
                'title' => "Permintaan Audit Toko VIP Sultan ({$auditCode})",
                'message' => "Tim Ahli JAVAFood telah menerima permintaan audit & optimasi Anda. Hasil review telah dikirim ke Live Chat CS & tercatat pada bukti {$auditCode}.",
                'invoice_id' => $auditCode,
                'plan_name' => 'Audit VIP Sultan',
                'amount' => 'Gratis (Hak Sultan)',
                'payment_method' => 'Jalur Prioritas Ahli',
                'expires_at' => now()->addDays(7)->format('d M Y'),
            ]);

            return redirect()->back()->with('success', "Permintaan Audit VIP Sultan ({$auditCode}) berhasil dikirim! Cek balasan Tim Ahli di Live Chat & tanda terima di Notifikasi.");
        }

        return redirect()->back();
    }

    private function createUserNotification(int $userId, array $payload): void
    {
        DB::table('notifications')->insert([
            'id' => (string) Str::uuid(),
            'type' => 'App\\Notifications\\MembershipNotification',
            'notifiable_type' => 'App\\Models\\User',
            'notifiable_id' => $userId,
            'data' => json_encode($payload),
            'read_at' => null,
            'created_at' => now(),
            'updated_at' => now(),
        ]);
    }

    private function generateSmartReply(string $userMsg, string $userName, bool $isPaid, string $role = 'user'): string
    {
        $lower = strtolower($userMsg);
        $prefix = $isPaid ? "[Member Prioritas] Halo Kak {$userName}! " : "Halo Kak {$userName}, ";

        if ($role === 'merchant' && (str_contains($lower, 'buah tangan') || str_contains($lower, 'bonus') || str_contains($lower, 'oleh-oleh') || str_contains($lower, 'hampers'))) {
            return $prefix . "Mitra aktif dapat mengklaim paket Buah Tangan langsung di halaman Membership sesuai masa aktif langganan (1 bulan, 2 bulan, atau 3 bulan).";
        }

        if (str_contains($lower, 'ketentuan') || str_contains($lower, 'syarat') || str_contains($lower, 'aturan') || str_contains($lower, 'tier') || str_contains($lower, 'langganan') || str_contains($lower, 'paket')) {
            if ($role === 'merchant') {
                return $prefix . "Untuk Mitra Warung tersedia 4 pilihan paket: Gratis (Rp 0), Ningrat (Rp 29.000 / 1 bulan), Juragan (Rp 69.000 / 3 bulan), dan Sultan (Rp 199.000 / 12 bulan). Semua transaksi dilengkapi tanda terima di menu Notifikasi.";
            }

            return $prefix . "Untuk Penikmat Kuliner tersedia 4 pilihan paket: Gratis (Rp 0), Pencicip (Rp 12.000 / 1 bulan), Pelancong (Rp 29.000 / 3 bulan), dan Penjelajah Sejati (Rp 89.000 / 12 bulan) dengan voucher mitra, rute wisata kuliner, kalkulator patungan, compare warung, dan folder favorit.";
        }

        if (str_contains($lower, 'rekomendasi') || str_contains($lower, 'makan') || str_contains($lower, 'kuliner') || str_contains($lower, 'enak')) {
            return $prefix . "Untuk kuliner berkuah segar Anda bisa mencoba Soto Bangkong atau Garang Asem Sari Rasa. Untuk kuliner legendaris tersedia Lumpia Gang Lombok, Gudeg Koyor Mbak Tum, dan Sate Kambing 29.";
        }

        return $prefix . "Pesan Anda sudah kami terima. Silakan informasikan jika ada hal lain terkait membership atau rekomendasi tempat makan.";
    }
}
