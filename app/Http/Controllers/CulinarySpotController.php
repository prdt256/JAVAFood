<?php

namespace App\Http\Controllers;

use App\Models\Category;
use App\Models\CulinarySpot;
use App\Models\Tag;
use App\Support\ActivityLogger;
use App\Support\CatalogCache;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Inertia\Inertia;

class CulinarySpotController extends Controller
{
    /**
     * Option B Editorial Landing Page (`/`): Hero, curated Java highlights (capped at 8),
     * heritage realms, and fast jump to `/jelajah`. Forwards legacy filter queries to `/jelajah`.
     */
    public function landing(Request $request)
    {
        if (
            $request->filled('search') ||
            $request->filled('category') ||
            $request->filled('city') ||
            $request->filled('tags') ||
            $request->filled('min_rating')
        ) {
            return redirect()->to('/jelajah?' . http_build_query($request->query()));
        }

        $payload = CatalogCache::remember('landing:showcase', 1800, function () {
            $featured = CulinarySpot::query()
                ->select([
                    'id',
                    'category_id',
                    'name',
                    'description',
                    'address',
                    'latitude',
                    'longitude',
                    'price',
                    'is_promoted',
                    'gallery_urls',
                    'menu_items',
                    'social_links',
                    'status',
                ])
                ->with([
                    'category:id,name',
                    'tags:id,name,slug',
                    'media',
                ])
                ->withRatingStats()
                ->approved()
                ->active()
                ->orderByDesc('is_promoted')
                ->orderBy('id')
                ->limit(16)
                ->get()
                ->map(function (CulinarySpot $spot) {
                    $firstMedia = $spot->media->first();
                    $whatsapp = $spot->social_links['whatsapp'] ?? null;

                    return [
                        'id' => $spot->id,
                        'name' => $spot->name,
                        'description' => $spot->description,
                        'address' => $spot->address,
                        'latitude' => $spot->latitude,
                        'longitude' => $spot->longitude,
                        'price' => $spot->price,
                        'is_promoted' => (bool) $spot->is_promoted,
                        'average_rating' => $spot->average_rating,
                        'review_count' => $spot->review_count,
                        'category' => $spot->category ? [
                            'id' => $spot->category->id,
                            'name' => $spot->category->name,
                        ] : null,
                        'tags' => $spot->tags->map(fn ($tag) => [
                            'id' => $tag->id,
                            'name' => $tag->name,
                            'slug' => $tag->slug,
                        ])->values()->all(),
                        'media' => $firstMedia ? [[
                            'id' => $firstMedia->id,
                            'original_url' => $firstMedia->getUrl(),
                        ]] : [],
                        'gallery_urls' => array_slice($spot->gallery_urls ?? [], 0, 3),
                        'menu_count' => is_array($spot->menu_items) ? count($spot->menu_items) : 0,
                        'social_links' => $whatsapp ? ['whatsapp' => $whatsapp] : null,
                    ];
                })
                ->values();

            return [
                'featuredSpots' => $featured->take(8)->values()->all(),
                'marqueeSpots' => $featured->map(fn (array $s) => [
                    'id' => $s['id'],
                    'name' => $s['name'],
                    'address' => $s['address'],
                    'price' => $s['price'],
                    'category_name' => $s['category']['name'] ?? 'Kuliner Jawa',
                    'media' => $s['media'],
                    'gallery_urls' => array_slice($s['gallery_urls'] ?? [], 0, 1),
                ])->values()->all(),
                'stats' => [
                    'totalSpots' => CulinarySpot::approved()->active()->count(),
                    'totalCategories' => Category::count(),
                ],
                'categories' => Category::orderBy('id')
                    ->get(['id', 'name'])
                    ->map(fn ($c) => ['id' => $c->id, 'name' => $c->name])
                    ->values()
                    ->all(),
            ];
        });

        return Inertia::render('Landing', $payload);
    }

    /**
     * About & Contact Page (`/about`) with live cached database statistics.
     */
    public function about()
    {
        $stats = CatalogCache::remember('about:stats', 1800, function () {
            $regionCount = Tag::query()
                ->where(function ($q) {
                    $q->where('slug', 'like', 'kota-%')
                        ->orWhere('slug', 'like', 'kab-%')
                        ->orWhere('slug', 'like', 'jakarta-%')
                        ->orWhere('slug', 'like', 'pulau-%')
                        ->orWhereIn('slug', [
                            'yogyakarta',
                            'kudus-pati',
                            'magelang-wonosobo',
                            'banyumas-tegal',
                            'pekalongan-cirebon',
                            'surabaya-madura',
                            'malang-batu',
                            'madiun-kediri',
                            'pandeglang-lebak',
                            'tangerang-selatan',
                        ]);
                })
                ->count();

            return [
                'totalSpots' => CulinarySpot::approved()->active()->count(),
                'totalRegions' => $regionCount,
                'totalCategories' => Category::count(),
            ];
        });

        return Inertia::render('About', [
            'stats' => $stats,
        ]);
    }

    /**
     * Interactive Map & Split Explorer (`/jelajah`): List all approved spots with search, filters, and pagination.
     */
    public function index(Request $request)
    {
        $filters = $request->only('search', 'category', 'tags', 'city', 'min_rating');
        $page = max(1, (int) $request->input('page', 1));
        $cacheKey = 'explorer:' . md5(json_encode([$filters, $page]));

        $spots = CatalogCache::remember($cacheKey, 1800, function () use ($request) {
            $query = CulinarySpot::query()
                ->select([
                    'id',
                    'category_id',
                    'name',
                    'description',
                    'address',
                    'latitude',
                    'longitude',
                    'price',
                    'is_promoted',
                    'gallery_urls',
                    'status',
                ])
                ->with([
                    'category:id,name',
                    'tags:id,name,slug',
                    'media',
                ])
                ->withRatingStats()
                ->approved()
                ->active();

            // Search by name, description, or address/city
            if ($request->filled('search')) {
                $search = strtolower((string) $request->search);
                $query->where(function ($q) use ($search) {
                    $q->whereRaw('LOWER(name) LIKE ?', ["%{$search}%"])
                        ->orWhereRaw('LOWER(description) LIKE ?', ["%{$search}%"])
                        ->orWhereRaw('LOWER(address) LIKE ?', ["%{$search}%"]);
                });
            }

            // Filter by category
            if ($request->filled('category')) {
                $query->whereHas('category', function ($q) use ($request) {
                    $q->where('name', $request->category);
                });
            }

            // Filter by tags
            if ($request->has('tags') && !empty($request->tags)) {
                $tagSlugs = is_array($request->tags) ? $request->tags : explode(',', $request->tags);
                $query->whereHas('tags', function ($q) use ($tagSlugs) {
                    $q->whereIn('slug', $tagSlugs);
                });
            }

            // Filter by city
            if ($request->filled('city') && $request->city !== 'Semua Kota') {
                $city = (string) $request->city;
                $query->where(function ($q) use ($city) {
                    $q->whereHas('tags', function ($tQ) use ($city) {
                        $tQ->where('name', $city)->orWhere('slug', Str::slug($city));
                    })->orWhereRaw('LOWER(address) LIKE ?', ['%' . strtolower($city) . '%']);
                });
            }

            // Filter by minimum rating (SQLite + MySQL strict-mode safe)
            if ($request->filled('min_rating')) {
                $minRating = (float) $request->min_rating;
                $query->whereRaw(
                    '(SELECT COALESCE(AVG(rating), 0) FROM reviews WHERE reviews.spot_id = culinary_spots.id) >= ?',
                    [$minRating]
                );
            }

            return $query
                ->paginate(600)
                ->withQueryString()
                ->through(function (CulinarySpot $spot) {
                    $firstMedia = $spot->media->first();
                    $firstGallery = is_array($spot->gallery_urls) && ! empty($spot->gallery_urls[0])
                        ? (string) $spot->gallery_urls[0]
                        : null;
                    $primaryImage = $firstMedia ? $firstMedia->getUrl() : $firstGallery;

                    return [
                        'id' => $spot->id,
                        'name' => $spot->name,
                        'description' => Str::limit((string) $spot->description, 120),
                        'address' => $spot->address,
                        'latitude' => $spot->latitude,
                        'longitude' => $spot->longitude,
                        'price' => $spot->price,
                        'is_promoted' => (bool) $spot->is_promoted,
                        'average_rating' => $spot->average_rating,
                        'review_count' => $spot->review_count,
                        'category' => $spot->category ? [
                            'id' => $spot->category->id,
                            'name' => $spot->category->name,
                        ] : null,
                        'tags' => $spot->tags->map(fn ($tag) => [
                            'id' => $tag->id,
                            'name' => $tag->name,
                            'slug' => $tag->slug,
                        ])->values()->all(),
                        'image_url' => $primaryImage,
                    ];
                })
                ->toArray();
        });

        return Inertia::render('Explorer', [
            'spots' => $spots,
            'filters' => $filters,
            'categories' => CatalogCache::remember(
                'categories',
                3600,
                fn () => Category::orderBy('id')->get(['id', 'name'])->map(fn ($c) => ['id' => $c->id, 'name' => $c->name])->values()->all()
            ),
            'availableTags' => CatalogCache::remember(
                'tags',
                3600,
                fn () => Tag::orderBy('id')->get(['id', 'name', 'slug'])->map(fn ($t) => ['id' => $t->id, 'name' => $t->name, 'slug' => $t->slug])->values()->all()
            ),
        ]);
    }

    /**
     * Show detail page for a single culinary spot.
     */
    public function show(Request $request, string $id)
    {
        $spot = CulinarySpot::with(['category', 'tags', 'reviews.user:id,name,role,subscription_tier,subscription_plan', 'reviews.media', 'media'])
            ->withRatingStats()
            ->findOrFail($id);

        $user = $request->user();
        $isAdmin = $user && $user->role === 'admin';
        $isOwner = $user && (int) $spot->owner_id === (int) $user->id;

        if ($spot->status === 'rejected' && ! $isAdmin) {
            abort(404, 'Tempat kuliner ini tidak tersedia.');
        }

        if ($spot->status === 'pending' && ! $isAdmin && ! $isOwner) {
            abort(404, 'Tempat kuliner ini masih menunggu verifikasi.');
        }

        return Inertia::render('CulinarySpotDetail', [
            'spot' => $spot,
        ]);
    }

    /**
     * Show direct spot creation form (Admin only).
     */
    public function createSubmission()
    {
        return Inertia::render('SubmitSpot', [
            'categories' => Category::all(['id', 'name']),
            'tags' => Tag::all(['id', 'name', 'slug']),
        ]);
    }

    /**
     * Store a spot directly with full Admin access (immediately approved).
     */
    public function submit(Request $request)
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'description' => ['required', 'string'],
            'category_id' => ['required', 'exists:categories,id'],
            'address' => ['nullable', 'string', 'max:255'],
            'latitude' => ['required', 'numeric', 'between:-90,90'],
            'longitude' => ['required', 'numeric', 'between:-180,180'],
            'price' => ['required', 'numeric', 'min:0'],
            'opening_hours' => ['nullable', 'string', 'max:100'],
            'contact_phone' => ['nullable', 'string', 'max:30'],
            'menu_items' => ['nullable', 'array'],
            'tags' => ['nullable', 'array'],
            'tags.*' => ['exists:tags,id'],
            'photos.*' => ['nullable', 'image', 'max:5120'],
        ]);

        $phone = ! empty($validated['contact_phone']) ? trim($validated['contact_phone']) : null;
        $menuItems = isset($validated['menu_items'])
            ? collect($validated['menu_items'])
                ->filter(fn ($m) => is_array($m) && ! empty(trim((string) ($m['name'] ?? ''))))
                ->values()
                ->all()
            : null;

        $spot = CulinarySpot::create([
            'name' => $validated['name'],
            'description' => $validated['description'],
            'category_id' => $validated['category_id'],
            'address' => ! empty($validated['address']) ? trim($validated['address']) : null,
            'latitude' => $validated['latitude'],
            'longitude' => $validated['longitude'],
            'price' => $validated['price'],
            'opening_hours' => ! empty($validated['opening_hours']) ? trim($validated['opening_hours']) : null,
            'contact_phone' => $phone,
            'social_links' => $phone ? ['whatsapp' => $phone] : null,
            'menu_items' => ! empty($menuItems) ? $menuItems : null,
            'status' => 'approved',
            'submitted_by' => $request->user()->id,
        ]);

        // Sync tags
        if (!empty($validated['tags'])) {
            $spot->tags()->sync($validated['tags']);
            CatalogCache::bump();
        }

        // Upload photos
        if ($request->hasFile('photos')) {
            foreach ($request->file('photos') as $photo) {
                $spot->addMedia($photo)->toMediaCollection('photos');
            }
        }

        ActivityLogger::record(
            $request->user(),
            'spot',
            'spot.created_admin',
            "Admin menambahkan tempat baru: {$spot->name}",
            'Langsung disetujui dan tayang di halaman Jelajah.',
            null,
            'CulinarySpot',
            $spot->id
        );

        return redirect('/spot/' . $spot->id)->with('success', 'Tempat kuliner berhasil ditambahkan langsung oleh Admin dan sudah tayang!');
    }

    /**
     * Store a new culinary spot (admin only).
     */
    public function store(Request $request)
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'description' => ['required', 'string'],
            'category_id' => ['required', 'exists:categories,id'],
            'address' => ['nullable', 'string', 'max:255'],
            'latitude' => ['required', 'numeric', 'between:-90,90'],
            'longitude' => ['required', 'numeric', 'between:-180,180'],
            'price' => ['required', 'numeric', 'min:0'],
            'tags' => ['nullable', 'array'],
            'tags.*' => ['exists:tags,id'],
            'photos.*' => ['nullable', 'image', 'max:5120'], // 5MB max per photo
        ]);

        $spot = CulinarySpot::create([
            ...collect($validated)->except(['tags', 'photos'])->all(),
            'status' => 'approved',
        ]);

        // Sync tags
        if (!empty($validated['tags'])) {
            $spot->tags()->sync($validated['tags']);
            CatalogCache::bump();
        }

        // Spatie Media: upload photos if provided
        if ($request->hasFile('photos')) {
            foreach ($request->file('photos') as $photo) {
                $spot->addMedia($photo)->toMediaCollection('photos');
            }
        }

        return redirect()->back()->with('success', 'Spot kuliner berhasil ditambahkan!');
    }

    /**
     * Update an existing culinary spot (admin only).
     */
    public function update(Request $request, string $id)
    {
        $spot = CulinarySpot::findOrFail($id);

        $validated = $request->validate([
            'name' => ['sometimes', 'string', 'max:255'],
            'description' => ['sometimes', 'string'],
            'category_id' => ['sometimes', 'exists:categories,id'],
            'address' => ['nullable', 'string', 'max:255'],
            'latitude' => ['sometimes', 'numeric', 'between:-90,90'],
            'longitude' => ['sometimes', 'numeric', 'between:-180,180'],
            'price' => ['sometimes', 'numeric', 'min:0'],
            'tags' => ['nullable', 'array'],
            'tags.*' => ['exists:tags,id'],
        ]);

        // 'tags' isn't a real culinary_spots column - it must never reach
        // update()/create() directly (CulinarySpot::$guarded is empty, so
        // Eloquent would try to write it as a column and throw a
        // "column not found" SQL error). Sync it via the pivot instead.
        $spot->update(collect($validated)->except('tags')->all());

        if (isset($validated['tags'])) {
            $spot->tags()->sync($validated['tags']);
            CatalogCache::bump();
        }

        return redirect()->back()->with('success', 'Spot kuliner berhasil diperbarui!');
    }

    /**
     * Append photos to a spot's gallery (admin only), capped at 5 total.
     */
    public function addPhotos(Request $request, string $id)
    {
        $spot = CulinarySpot::findOrFail($id);

        $slotsLeft = max(0, 5 - $spot->getMedia('photos')->count());

        $request->validate([
            'photos' => ['required', 'array', 'min:1', 'max:' . max($slotsLeft, 1)],
            'photos.*' => ['image', 'max:5120'],
        ]);

        if ($slotsLeft === 0) {
            return redirect()->back()->withErrors(['photos' => 'Maksimal 5 foto per tempat. Hapus foto lama dulu untuk menambah yang baru.']);
        }

        foreach (array_slice($request->file('photos'), 0, $slotsLeft) as $photo) {
            $spot->addMedia($photo)->toMediaCollection('photos');
        }

        return redirect()->back()->with('success', 'Foto berhasil ditambahkan!');
    }

    /**
     * Remove a single photo from a spot's gallery (admin only).
     */
    public function deletePhoto(string $id, int $mediaId)
    {
        $spot = CulinarySpot::findOrFail($id);
        $spot->getMedia('photos')->firstWhere('id', $mediaId)?->delete();

        return redirect()->back()->with('success', 'Foto berhasil dihapus!');
    }

    /**
     * Directly mark a spot as closed (Admin direct control).
     */
    public function reportClose(Request $request, string $id)
    {
        $spot = CulinarySpot::findOrFail($id);
        
        $validated = $request->validate([
            'reason' => ['required', 'string', 'min:5', 'max:255'],
        ]);

        $spot->update([
            'status' => 'closed',
            'closed_reason' => $validated['reason'],
        ]);

        return redirect()->back()->with('success', 'Status tempat berhasil diperbarui menjadi Tutup Permanen oleh Admin.');
    }
}
