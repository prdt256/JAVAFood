<?php

namespace App\Http\Controllers;

use App\Models\ActivityLog;
use App\Models\Analytic;
use App\Models\Category;
use App\Models\CulinarySpot;
use App\Models\Review;
use App\Models\Tag;
use App\Models\Transaction;
use App\Support\ActivityLogger;
use App\Support\MembershipPlanCatalog;
use App\Support\PanelNotifier;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;

class MerchantDashboardController extends Controller
{
    /**
     * Merchant analytics dashboard, SEO health score, and customer review management.
     */
    public function index(Request $request)
    {
        $user = $request->user();
        $spots = $this->getMerchantSpots($user);
        $spotIds = $spots->pluck('id');

        $analytics = Analytic::whereIn('spot_id', $spotIds)
            ->where('created_at', '>=', now()->subDays(30))
            ->select(DB::raw("DATE(created_at) as date"), 'event_type', DB::raw("COUNT(*) as count"))
            ->groupBy('date', 'event_type')
            ->orderBy('date')
            ->get();

        $totalViews = Analytic::whereIn('spot_id', $spotIds)->where('event_type', 'view')->count();
        $totalClicks = Analytic::whereIn('spot_id', $spotIds)->where('event_type', 'click')->count();

        $transactions = Transaction::where('user_id', $user->id)
            ->with('culinarySpot')
            ->orderByDesc('created_at')
            ->get();

        $avgRating = CulinarySpot::whereIn('id', $spotIds)
            ->withAvg('reviews', 'rating')
            ->get()
            ->avg('reviews_avg_rating') ?? 0;

        // Customer reviews on merchant's spots (for Official Owner Reply)
        $reviews = Review::whereIn('spot_id', $spotIds)
            ->with(['user:id,name', 'culinarySpot:id,name'])
            ->orderByDesc('created_at')
            ->limit(15)
            ->get();

        // Compute SEO Health Score per shop
        $seoReports = $spots->map(function (CulinarySpot $spot) {
            $checks = [
                [
                    'label' => 'Nama & Kata Kunci Lokasi Spesifik',
                    'passed' => strlen($spot->name ?? '') >= 10 && !empty($spot->address),
                    'points' => 20,
                    'tip' => 'Sertakan nama kuliner khas & area di Nama/Alamat (misal: Soto Bangkong Kota Semarang).',
                ],
                [
                    'label' => 'Deskripsi Kaya Kata Kunci (>= 80 karakter)',
                    'passed' => strlen($spot->description ?? '') >= 80,
                    'points' => 20,
                    'tip' => 'Tulis deskripsi minimal 80 karakter yang menjelaskan cita rasa, sejarah, dan keunikan menu.',
                ],
                [
                    'label' => 'Karusel Menu & Harga Lengkap (>= 3 Menu)',
                    'passed' => is_array($spot->menu_items) && count($spot->menu_items) >= 3,
                    'points' => 25,
                    'tip' => 'Tambahkan minimal 3 menu beserta harga & label badge di Edit Toko agar muncul di slider.',
                ],
                [
                    'label' => 'Kontak Langsung (WA, IG, Tele, X) Aktif',
                    'passed' => !empty($spot->contact_phone) || !empty($spot->social_links['whatsapp'] ?? null),
                    'points' => 20,
                    'tip' => 'Lengkapi nomor WhatsApp & sosmed agar tombol klik langsung aktif dan meningkatkan konversi.',
                ],
                [
                    'label' => 'Interaksi & Rating Ulasan Pelanggan',
                    'passed' => ($spot->review_count ?? 0) >= 1,
                    'points' => 15,
                    'tip' => 'Balas ulasan pelanggan secara rutin untuk menaikkan kepercayaan & peringkat SEO.',
                ],
            ];

            $score = collect($checks)->where('passed', true)->sum('points');

            return [
                'spot_id' => $spot->id,
                'spot_name' => $spot->name,
                'status' => $spot->status,
                'is_promoted' => (bool) $spot->is_promoted,
                'score' => $score,
                'checks' => $checks,
            ];
        });

        return Inertia::render('Merchant/Dashboard', [
            'spots' => $spots,
            'analytics' => $analytics,
            'totalViews' => $totalViews,
            'totalClicks' => $totalClicks,
            'transactions' => $transactions,
            'avgRating' => round($avgRating, 1),
            'reviews' => $reviews,
            'seoReports' => $seoReports,
        ]);
    }

    /**
     * List merchant's shops.
     */
    public function shops(Request $request)
    {
        $shops = $this->getMerchantSpots($request->user());

        return Inertia::render('Merchant/MyShops', [
            'shops' => $shops,
        ]);
    }

    /**
     * Show create shop form.
     */
    public function createShop()
    {
        return Inertia::render('Merchant/RegisterShop', [
            'categories' => Category::all(['id', 'name']),
            'tags' => Tag::all(['id', 'name', 'slug']),
        ]);
    }

    /**
     * Store a new shop (submitted by Merchant -> pending Admin verification).
     * Only Admin has direct publish access without moderation.
     */
    public function storeShop(Request $request)
    {
        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'description' => 'required|string',
            'category_id' => 'required|exists:categories,id',
            'latitude' => 'required|numeric',
            'longitude' => 'required|numeric',
            'price' => 'required|numeric|min:0',
            'address' => 'nullable|string|max:500',
            'operating_hours' => 'nullable|string|max:100',
            'phone' => 'nullable|string|max:30',
            'instagram' => 'nullable|string|max:100',
            'telegram' => 'nullable|string|max:100',
            'x_twitter' => 'nullable|string|max:100',
            'menu_items' => 'nullable|array',
            'photo' => 'nullable|image|max:5120',
            'tags' => 'nullable|array',
            'tags.*' => 'exists:tags,id',
        ]);

        $phone = ! empty($validated['phone']) ? trim($validated['phone']) : null;
        $menuItems = isset($validated['menu_items'])
            ? collect($validated['menu_items'])
                ->filter(fn ($m) => is_array($m) && ! empty(trim((string) ($m['name'] ?? ''))))
                ->values()
                ->all()
            : null;

        $socialLinks = array_filter([
            'whatsapp' => $phone,
            'instagram' => ! empty($validated['instagram']) ? trim($validated['instagram']) : null,
            'telegram' => ! empty($validated['telegram']) ? trim($validated['telegram']) : null,
            'threads' => ! empty($validated['x_twitter']) ? trim($validated['x_twitter']) : null,
        ], fn ($v) => $v !== null && $v !== '');

        $spot = CulinarySpot::create([
            'owner_id' => $request->user()->id,
            'submitted_by' => $request->user()->id,
            'name' => $validated['name'],
            'description' => $validated['description'],
            'category_id' => $validated['category_id'],
            'latitude' => $validated['latitude'],
            'longitude' => $validated['longitude'],
            'price' => $validated['price'],
            'address' => ! empty($validated['address']) ? trim($validated['address']) : null,
            'opening_hours' => ! empty($validated['operating_hours']) ? trim($validated['operating_hours']) : null,
            'contact_phone' => $phone,
            'social_links' => ! empty($socialLinks) ? $socialLinks : null,
            'menu_items' => ! empty($menuItems) ? $menuItems : null,
            'status' => $request->user()->role === 'admin' ? 'approved' : 'pending',
            'is_promoted' => false,
        ]);

        if ($request->hasFile('photo')) {
            $spot->addMediaFromRequest('photo')
                ->toMediaCollection('photos');
        }

        // Sync tags
        if ($request->has('tags')) {
            $spot->tags()->sync($request->tags);
        }

        ActivityLogger::record(
            $request->user(),
            'spot',
            'spot.created',
            "Mendaftarkan toko baru: {$spot->name}",
            $request->user()->role === 'admin'
                ? 'Toko langsung tayang (Akses Admin).'
                : 'Pengajuan toko dikirim dan menunggu verifikasi Admin.',
            $request->user()->id,
            'CulinarySpot',
            $spot->id
        );

        if ($spot->status === 'pending') {
            PanelNotifier::notifyAdmins([
                'category' => 'spot_pending',
                'title' => "Pengajuan Toko Baru — {$spot->name}",
                'message' => "{$request->user()->name} mengajukan tempat baru '{$spot->name}'. Silakan tinjau di menu Menunggu.",
                'action_url' => '/admin/dashboard?tab=pending',
            ], $request->user()->id);
        }

        $msg = $request->user()->role === 'admin'
            ? 'Toko berhasil didaftarkan dan langsung tayang (Akses Admin)!'
            : 'Pengajuan cabang/toko baru berhasil dikirim! Menunggu verifikasi Admin sebelum tayang ke publik.';

        return redirect()->route('merchant.shops')->with('success', $msg);
    }

    /**
     * Show edit shop form.
     */
    public function editShop(Request $request, int $id)
    {
        $spot = CulinarySpot::where('id', $id)
            ->where(function ($q) use ($request) {
                $q->where('owner_id', $request->user()->id);
                if ($request->user()->role === 'admin') {
                    $q->orWhereNotNull('id');
                }
            })
            ->firstOrFail();

        return Inertia::render('Merchant/RegisterShop', [
            'categories' => Category::all(['id', 'name']),
            'tags' => Tag::all(['id', 'name', 'slug']),
            'shop' => $spot->load(['tags', 'media']),
        ]);
    }

    /**
     * Update a shop (including Menu Items, Price Promo, Social Links, & SEO Details).
     */
    public function updateShop(Request $request, int $id)
    {
        $spot = CulinarySpot::where('id', $id)
            ->where(function ($q) use ($request) {
                $q->where('owner_id', $request->user()->id);
                if ($request->user()->role === 'admin') {
                    $q->orWhereNotNull('id');
                }
            })
            ->firstOrFail();

        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'description' => 'required|string',
            'category_id' => 'required|exists:categories,id',
            'latitude' => 'required|numeric',
            'longitude' => 'required|numeric',
            'price' => 'required|numeric|min:0',
            'address' => 'nullable|string|max:500',
            'operating_hours' => 'nullable|string|max:100',
            'phone' => 'nullable|string|max:30',
            'instagram' => 'nullable|string|max:100',
            'telegram' => 'nullable|string|max:100',
            'x_twitter' => 'nullable|string|max:100',
            'menu_items' => 'nullable|array',
            'photo' => 'nullable|image|max:5120',
            'tags' => 'nullable|array',
            'tags.*' => 'exists:tags,id',
        ]);

        $phone = array_key_exists('phone', $validated)
            ? (! empty($validated['phone']) ? trim($validated['phone']) : null)
            : $spot->contact_phone;
        $existingSocials = is_array($spot->social_links) ? $spot->social_links : [];
        $socialLinks = array_filter([
            'whatsapp' => $phone,
            'instagram' => array_key_exists('instagram', $validated) ? trim((string) $validated['instagram']) : ($existingSocials['instagram'] ?? null),
            'telegram' => array_key_exists('telegram', $validated) ? trim((string) $validated['telegram']) : ($existingSocials['telegram'] ?? null),
            'threads' => array_key_exists('x_twitter', $validated) ? trim((string) $validated['x_twitter']) : ($existingSocials['threads'] ?? ($existingSocials['x_twitter'] ?? null)),
        ], fn ($v) => $v !== null && $v !== '');

        $menuItems = isset($validated['menu_items'])
            ? collect($validated['menu_items'])
                ->filter(fn ($m) => is_array($m) && ! empty(trim((string) ($m['name'] ?? ''))))
                ->values()
                ->all()
            : $spot->menu_items;

        $wasRejected = $spot->status === 'rejected';

        $spot->update([
            'name' => $validated['name'],
            'description' => $validated['description'],
            'category_id' => $validated['category_id'],
            'latitude' => $validated['latitude'],
            'longitude' => $validated['longitude'],
            'price' => $validated['price'],
            'address' => $validated['address'] ?? $spot->address,
            'opening_hours' => array_key_exists('operating_hours', $validated) ? ($validated['operating_hours'] ?: null) : $spot->opening_hours,
            'contact_phone' => $phone,
            'social_links' => ! empty($socialLinks) ? $socialLinks : null,
            'menu_items' => ! empty($menuItems) ? $menuItems : null,
            'status' => $wasRejected && $request->user()->role !== 'admin' ? 'pending' : $spot->status,
        ]);

        if ($request->hasFile('photo')) {
            $spot->clearMediaCollection('photos');
            $spot->addMediaFromRequest('photo')
                ->toMediaCollection('photos');
        }

        // Sync tags
        if ($request->has('tags')) {
            $spot->tags()->sync($request->tags);
        }

        ActivityLogger::record(
            $request->user(),
            'spot',
            'spot.updated',
            "Memperbarui data toko: {$spot->name}",
            $wasRejected && $request->user()->role !== 'admin'
                ? 'Toko diperbaiki dan diajukan ulang untuk verifikasi Admin.'
                : 'Informasi toko, menu, atau optimasi SEO berhasil diperbarui.',
            $spot->owner_id ?: $request->user()->id,
            'CulinarySpot',
            $spot->id
        );

        if ($wasRejected && $request->user()->role !== 'admin') {
            PanelNotifier::notifyAdmins([
                'category' => 'spot_pending',
                'title' => "Pengajuan Ulang Toko — {$spot->name}",
                'message' => "{$request->user()->name} memperbaiki & mengajukan ulang '{$spot->name}' untuk diverifikasi.",
                'action_url' => '/admin/dashboard?tab=pending',
            ], $request->user()->id);
        }

        return redirect()->route('merchant.shops')->with('success', 'Data toko, menu, sosmed, & optimasi SEO berhasil diperbarui!');
    }

    /**
     * Show promotion overview (promoted spots first) and package submission modal.
     */
    public function promotion(Request $request)
    {
        $user = $request->user();
        $spots = $this->getMerchantSpots($user)
            ->reject(fn (CulinarySpot $s) => in_array($s->status, ['rejected', 'closed'], true))
            ->values();
        $spots->loadMissing('media');

        $promoTransactions = Transaction::where('user_id', $user->id)
            ->where('type', 'spot_promotion')
            ->with('culinarySpot:id,name')
            ->orderByDesc('created_at')
            ->get();

        $txBySpot = $promoTransactions->groupBy('spot_id');

        $mappedSpots = $spots->map(function (CulinarySpot $spot) use ($txBySpot) {
            $spotTxs = $txBySpot->get($spot->id, collect());
            $latestPaid = $spotTxs->firstWhere('status', 'paid');
            $latestPending = $spotTxs->firstWhere('status', 'pending');
            $firstMedia = $spot->media->first();
            $imageUrl = $firstMedia
                ? $firstMedia->getUrl()
                : ($spot->gallery_urls[0] ?? '/images/food/nasi.webp');

            return [
                'id' => $spot->id,
                'name' => $spot->name,
                'address' => $spot->address ?: 'Pulau Jawa',
                'price' => (float) $spot->price,
                'status' => $spot->status,
                'is_promoted' => (bool) $spot->is_promoted,
                'category_name' => $spot->category?->name ?: 'Kuliner Jawa',
                'image_url' => $imageUrl,
                'active_promo' => $latestPaid ? [
                    'order_id' => $latestPaid->order_id,
                    'package_name' => $latestPaid->package_name ?: 'Promosi Toko',
                    'amount' => (float) $latestPaid->amount,
                    'paid_at' => $latestPaid->paid_at?->format('d M Y'),
                ] : null,
                'pending_promo' => $latestPending ? [
                    'order_id' => $latestPending->order_id,
                    'package_name' => $latestPending->package_name ?: 'Promosi Toko',
                    'amount' => (float) $latestPending->amount,
                    'payment_method' => $latestPending->payment_method ?: 'Transfer Manual',
                    'created_at' => $latestPending->created_at?->format('d M Y, H:i'),
                ] : null,
            ];
        })->values();

        return Inertia::render('Merchant/Promotion', [
            'spots' => $mappedSpots,
        ]);
    }

    /**
     * Show Membership Hub embedded inside the Merchant panel.
     */
    public function membership(Request $request)
    {
        $user = $request->user();
        $daysRemaining = 0;
        if ($user && $user->subscription_expires_at && $user->subscription_tier === 'paid') {
            $daysRemaining = max(1, (int) ceil(now()->diffInDays($user->subscription_expires_at, false)));
        }

        $normalizedPlan = $user
            ? MembershipPlanCatalog::normalizePlanForRole($user->subscription_plan, $user->role ?? 'merchant')
            : null;

        return Inertia::render('Merchant/Membership', [
            'userTier' => $user ? ($user->subscription_tier ?? 'free') : 'free',
            'userPlan' => $normalizedPlan,
            'streakMonths' => $user ? ($user->subscription_streak_months ?? 0) : 0,
            'expiresAt' => $user?->subscription_expires_at?->format('d M Y'),
            'daysRemaining' => $daysRemaining,
            'claims' => $user ? ($user->buah_tangan_claims ?? []) : [],
            'merchantSpots' => MembershipController::merchantSpotsForSeo($user),
        ]);
    }

    /**
     * Apply optimized shop name & description directly from the SEO Calculator.
     */
    public function applySeo(Request $request)
    {
        $user = $request->user();
        $isPaidOrAdmin = ($user->subscription_tier ?? 'free') === 'paid' || ($user->role ?? '') === 'admin';
        if (! $isPaidOrAdmin) {
            return back()->with('error', 'Aktifkan minimal Paket Ningrat untuk menyimpan optimasi SEO langsung ke toko.');
        }

        $validated = $request->validate([
            'spot_id' => ['required', 'integer'],
            'name' => ['required', 'string', 'min:3', 'max:255'],
            'description' => ['required', 'string', 'min:10', 'max:3000'],
        ]);

        $spot = CulinarySpot::where('id', $validated['spot_id'])
            ->where(function ($q) use ($user) {
                $q->where('owner_id', $user->id);
                if (($user->role ?? '') === 'admin') {
                    $q->orWhereNotNull('id');
                }
            })
            ->firstOrFail();

        $spot->update([
            'name' => trim($validated['name']),
            'description' => trim($validated['description']),
        ]);

        ActivityLogger::record(
            $user,
            'spot',
            'spot.seo_applied',
            "Menerapkan optimasi SEO pada toko: {$spot->name}",
            'Nama toko dan deskripsi diperbarui langsung melalui Kalkulator Skor SEO.',
            $spot->owner_id ?: $user->id,
            'CulinarySpot',
            $spot->id
        );

        return back()->with('success', "Optimasi SEO berhasil disimpan ke toko \"{$spot->name}\"!");
    }

    /**
     * Show payments history.
     */
    public function payments(Request $request)
    {
        $transactions = Transaction::where('user_id', $request->user()->id)
            ->with('culinarySpot')
            ->orderByDesc('created_at')
            ->get();

        return Inertia::render('Merchant/Payments', [
            'transactions' => $transactions,
        ]);
    }

    /**
     * Show activity logs for this merchant (own actions + Admin actions targeting this merchant).
     */
    public function logs(Request $request)
    {
        $userId = $request->user()->id;

        $logs = ActivityLog::where(function ($q) use ($userId) {
            $q->where('user_id', $userId)
                ->orWhere('target_user_id', $userId);
        })
            ->orderByDesc('created_at')
            ->limit(150)
            ->get()
            ->map(fn (ActivityLog $log) => [
                'id' => $log->id,
                'actor_name' => $log->actor_name ?: 'Sistem',
                'actor_role' => $log->actor_role,
                'is_self' => (int) $log->user_id === (int) $userId,
                'category' => $log->category,
                'action' => $log->action,
                'title' => $log->title,
                'description' => $log->description,
                'created_at' => $log->created_at?->format('d M Y, H:i'),
            ])
            ->values()
            ->all();

        return Inertia::render('Merchant/ActivityLogs', [
            'logs' => $logs,
        ]);
    }

    /**
     * Get culinary spots owned by the merchant.
     * Falls back to spots linked via paid transactions for backward compatibility.
     */
    private function getMerchantSpots($user, array $columns = ['*'])
    {
        // Primary: spots directly owned by this merchant
        $ownedSpots = CulinarySpot::where('owner_id', $user->id);

        if ($ownedSpots->count() > 0) {
            return $ownedSpots->with(['category', 'media'])->get($columns);
        }

        // Fallback: spots linked via paid transactions (backward compat)
        $spotIds = Transaction::where('user_id', $user->id)
            ->where('status', 'paid')
            ->whereNotNull('spot_id')
            ->pluck('spot_id')
            ->unique();

        return CulinarySpot::with(['category', 'media'])
            ->whereIn('id', $spotIds)
            ->get($columns);
    }
}
