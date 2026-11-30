<?php

namespace App\Http\Controllers;

use App\Models\Review;
use App\Models\CulinarySpot;
use App\Support\ActivityLogger;
use App\Support\PanelNotifier;
use Illuminate\Http\Request;

class ReviewController extends Controller
{
    /**
     * Store a new review for a culinary spot.
     */
    public function store(Request $request)
    {
        $validated = $request->validate([
            'spot_id' => ['required', 'exists:culinary_spots,id'],
            'rating' => ['required', 'integer', 'min:1', 'max:5'],
            'comment' => ['required', 'string', 'max:1000'],
            'photos.*' => ['nullable', 'image', 'max:5120'],
        ]);

        $review = Review::create([
            'user_id' => $request->user()->id,
            'spot_id' => $validated['spot_id'],
            'rating' => $validated['rating'],
            'comment' => $validated['comment'],
            'is_verified' => true, // auto-verify for logged-in users
        ]);

        // Spatie Media: upload review photos
        if ($request->hasFile('photos')) {
            foreach ($request->file('photos') as $photo) {
                $review->addMedia($photo)->toMediaCollection('review_photos');
            }
        }

        // Notify merchant owner when a customer leaves a review
        $spot = CulinarySpot::find($validated['spot_id']);
        if ($spot && $spot->owner_id && (int) $spot->owner_id !== (int) $request->user()->id) {
            PanelNotifier::notifyUser($spot->owner_id, [
                'category' => 'review_new',
                'title' => "Ulasan Baru ({$validated['rating']}★) — {$spot->name}",
                'message' => "{$request->user()->name}: \"" . mb_strimwidth($validated['comment'], 0, 100, '...') . '"',
                'action_url' => '/merchant/dashboard',
            ]);
        }

        return redirect()->back()->with('success', 'Ulasan berhasil ditambahkan!');
    }

    /**
     * Update a review (only within 24 hours of creation).
     */
    public function update(Request $request, int $id)
    {
        $review = Review::where('user_id', $request->user()->id)->findOrFail($id);

        if (!$review->isEditable()) {
            return redirect()->back()->with('error', 'Review hanya bisa diedit dalam 24 jam pertama.');
        }

        $validated = $request->validate([
            'rating' => ['required', 'integer', 'min:1', 'max:5'],
            'comment' => ['required', 'string', 'max:1000'],
        ]);

        $review->update($validated);

        return redirect()->back()->with('success', 'Ulasan berhasil diperbarui!');
    }

    /**
     * Post or update an official owner/merchant/admin reply to a customer review.
     */
    public function reply(Request $request, int $id)
    {
        $review = Review::with('culinarySpot')->findOrFail($id);
        $user = $request->user();

        $isOwner = $review->culinarySpot && (int) $review->culinarySpot->owner_id === (int) $user->id;
        $isAdmin = $user->role === 'admin';

        if (!$isOwner && !$isAdmin) {
            abort(403, 'Hanya Pemilik Warung terkait atau Admin yang dapat memberikan balasan resmi.');
        }

        $validated = $request->validate([
            'owner_reply' => ['required', 'string', 'max:1000'],
        ]);

        $review->update([
            'owner_reply' => $validated['owner_reply'],
            'owner_replied_at' => now(),
        ]);

        ActivityLogger::record(
            $user,
            'review',
            'review.replied',
            'Membalas ulasan di ' . ($review->culinarySpot?->name ?? 'Toko'),
            mb_strimwidth($validated['owner_reply'], 0, 140, '...'),
            $review->culinarySpot?->owner_id ?: $user->id,
            'Review',
            $review->id
        );

        return redirect()->back()->with('success', 'Balasan resmi pemilik toko berhasil disimpan!');
    }
}
