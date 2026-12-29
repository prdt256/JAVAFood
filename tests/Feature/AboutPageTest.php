<?php

use App\Models\Category;
use App\Models\CulinarySpot;
use App\Models\Tag;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;

uses(RefreshDatabase::class);

test('about page passes live database counts for spots, regions, and categories', function () {
    $cat1 = Category::create(['name' => 'Soto']);
    $cat2 = Category::create(['name' => 'Sate']);

    Tag::create(['name' => 'Kota Semarang', 'slug' => 'kota-semarang']);
    Tag::create(['name' => 'Kab. Bantul', 'slug' => 'kab-bantul']);
    Tag::create(['name' => 'Halal', 'slug' => 'halal']); // non-region tag

    CulinarySpot::create([
        'name' => 'Soto Bangkong',
        'latitude' => -6.99,
        'longitude' => 110.43,
        'price' => 25000,
        'category_id' => $cat1->id,
        'status' => 'approved',
    ]);

    CulinarySpot::create([
        'name' => 'Sate Klathak',
        'latitude' => -7.86,
        'longitude' => 110.39,
        'price' => 30000,
        'category_id' => $cat2->id,
        'status' => 'approved',
    ]);

    // Pending spot should not be counted
    CulinarySpot::create([
        'name' => 'Warung Pending',
        'latitude' => -7.0,
        'longitude' => 110.4,
        'price' => 15000,
        'category_id' => $cat1->id,
        'status' => 'pending',
    ]);

    $this->get('/about')
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('About')
            ->where('stats.totalSpots', 2)
            ->where('stats.totalRegions', 2)
            ->where('stats.totalCategories', 2)
        );
});
