<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\CulinarySpot;
use Illuminate\Http\Request;

class SpotApiController extends Controller
{
    /**
     * Get all culinary spots
     */
    public function index()
    {
        $spots = CulinarySpot::with(['category', 'tags'])
            ->approved()
            ->active()
            ->withRatingStats()
            ->paginate(10);

        return response()->json([
            'success' => true,
            'data' => $spots,
        ]);
    }

    /**
     * Store a newly created culinary spot
     */
    public function store(Request $request)
    {
        $role = $request->user()->role ?? 'user';
        if (! in_array($role, ['merchant', 'admin'], true)) {
            return response()->json([
                'success' => false,
                'message' => 'Hanya Merchant atau Admin yang dapat menambahkan tempat kuliner.',
            ], 403);
        }

        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'description' => 'required|string',
            'address' => 'required|string',
            'latitude' => 'required|numeric',
            'longitude' => 'required|numeric',
            'category_id' => 'required|exists:categories,id',
            'price' => 'nullable|numeric',
        ]);

        $validated['owner_id'] = $request->user()->id;
        $validated['submitted_by'] = $request->user()->id;
        $validated['status'] = $role === 'admin' ? 'approved' : 'pending';

        $spot = CulinarySpot::create($validated);

        return response()->json([
            'success' => true,
            'message' => 'Spot created successfully',
            'data' => $spot,
        ], 201);
    }

    /**
     * Display the specified culinary spot
     */
    public function show(Request $request, $id)
    {
        $spot = CulinarySpot::with(['category', 'tags', 'reviews'])->find($id);

        if (! $spot) {
            return response()->json([
                'success' => false,
                'message' => 'Spot not found',
            ], 404);
        }

        $user = $request->user();
        $isAdmin = $user && $user->role === 'admin';
        $isOwner = $user && (int) $spot->owner_id === (int) $user->id;

        if ($spot->status !== 'approved' && ! $isAdmin && ! ($spot->status === 'pending' && $isOwner)) {
            return response()->json([
                'success' => false,
                'message' => 'Spot not found',
            ], 404);
        }

        return response()->json([
            'success' => true,
            'data' => $spot,
        ]);
    }

    /**
     * Update the specified culinary spot
     */
    public function update(Request $request, $id)
    {
        $spot = CulinarySpot::find($id);

        if (!$spot) {
            return response()->json([
                'success' => false,
                'message' => 'Spot not found'
            ], 404);
        }

        // Only allow owner or admin
        if ($spot->owner_id !== $request->user()->id && $request->user()->role !== 'admin') {
            return response()->json([
                'success' => false,
                'message' => 'Unauthorized'
            ], 403);
        }

        $validated = $request->validate([
            'name' => 'sometimes|required|string|max:255',
            'description' => 'sometimes|required|string',
            'address' => 'sometimes|required|string',
            'latitude' => 'sometimes|required|numeric',
            'longitude' => 'sometimes|required|numeric',
            'category_id' => 'sometimes|required|exists:categories,id',
            'price' => 'nullable|numeric'
        ]);

        $spot->update($validated);

        return response()->json([
            'success' => true,
            'message' => 'Spot updated successfully',
            'data' => $spot
        ]);
    }

    /**
     * Remove the specified culinary spot
     */
    public function destroy(Request $request, $id)
    {
        $spot = CulinarySpot::find($id);

        if (!$spot) {
            return response()->json([
                'success' => false,
                'message' => 'Spot not found'
            ], 404);
        }

        // Only allow owner or admin
        if ($spot->owner_id !== $request->user()->id && $request->user()->role !== 'admin') {
            return response()->json([
                'success' => false,
                'message' => 'Unauthorized'
            ], 403);
        }

        $spot->delete();

        return response()->json([
            'success' => true,
            'message' => 'Spot deleted successfully'
        ]);
    }
}
