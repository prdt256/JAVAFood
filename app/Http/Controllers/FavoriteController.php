<?php

namespace App\Http\Controllers;

use App\Models\CulinarySpot;
use App\Models\Favorite;
use Illuminate\Http\Request;
use Inertia\Inertia;

class FavoriteController extends Controller
{
    public function index(Request $request)
    {
        $user = $request->user();
        $canManageFolders = ($user->subscription_tier ?? 'free') === 'paid' || $user->role === 'admin';

        $favorites = $user->favorites()
            ->with(['culinarySpot' => function ($query) {
                $query->with(['category', 'media'])->withAvg('reviews', 'rating')->withCount('reviews');
            }])
            ->get()
            ->filter(fn ($favorite) => $favorite->culinarySpot !== null)
            ->map(function ($favorite) {
                $spot = $favorite->culinarySpot;
                $spot->average_rating = round($spot->reviews_avg_rating ?? 0, 1);
                $spot->review_count = $spot->reviews_count ?? 0;
                $spot->folder_name = $favorite->folder_name;
                return $spot;
            })
            ->values();

        $suggestions = [];
        if ($favorites->isEmpty()) {
            $suggestions = CulinarySpot::with('category')
                ->approved()
                ->active()
                ->withAvg('reviews', 'rating')
                ->withCount('reviews')
                ->orderByDesc('reviews_count')
                ->limit(2)
                ->get()
                ->map(function ($spot) {
                    $spot->average_rating = round($spot->reviews_avg_rating ?? 0, 1);
                    $spot->review_count = $spot->reviews_count ?? 0;
                    return $spot;
                });
        }

        return Inertia::render('Favorites', [
            'favorites' => $favorites,
            'suggestions' => $suggestions,
            'canManageFolders' => $canManageFolders,
        ]);
    }

    public function toggle(Request $request, $id)
    {
        $spot = CulinarySpot::findOrFail($id);
        $user = $request->user();

        $favorite = Favorite::where('user_id', $user->id)
            ->where('culinary_spot_id', $spot->id)
            ->first();

        if ($favorite) {
            $favorite->delete();
            return back()->with('success', 'Dihapus dari Favorit');
        }

        Favorite::create([
            'user_id' => $user->id,
            'culinary_spot_id' => $spot->id,
            'folder_name' => null,
        ]);

        return back()->with('success', 'Ditambahkan ke Favorit');
    }

    /**
     * Organize a favorite spot into a custom folder (Paid Members & Admin only).
     */
    public function updateFolder(Request $request, int $id)
    {
        $user = $request->user();
        $canManageFolders = ($user->subscription_tier ?? 'free') === 'paid' || $user->role === 'admin';

        if (! $canManageFolders) {
            abort(403, 'Fitur Folder Koleksi Favorit khusus Member aktif atau Admin.');
        }

        $validated = $request->validate([
            'folder_name' => ['nullable', 'string', 'max:60'],
        ]);

        $favorite = Favorite::where('user_id', $user->id)
            ->where('culinary_spot_id', $id)
            ->firstOrFail();

        $cleanFolder = isset($validated['folder_name']) ? trim($validated['folder_name']) : null;
        $favorite->update([
            'folder_name' => $cleanFolder !== '' ? $cleanFolder : null,
        ]);

        return back()->with(
            'success',
            $favorite->folder_name
                ? "Dipindahkan ke folder '{$favorite->folder_name}'."
                : 'Dipindahkan ke folder Umum.'
        );
    }
}
