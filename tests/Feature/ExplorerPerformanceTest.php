<?php

use App\Models\Category;
use App\Models\CulinarySpot;
use App\Models\Review;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;

uses(RefreshDatabase::class);

test('explorer and landing avoid N+1 queries and auto-invalidate cache on content changes', function () {
    $category = Category::create(['name' => 'Kuliner Kuah']);
    $user = User::factory()->create();

    foreach (range(1, 8) as $i) {
        $spot = CulinarySpot::create([
            'name' => "Warung Nusantara {$i}",
            'description' => "Kisah rasa warisan ke-{$i}.",
            'address' => 'Kota Semarang',
            'latitude' => -6.98 + ($i * 0.001),
            'longitude' => 110.42 + ($i * 0.001),
            'price' => 25000,
            'category_id' => $category->id,
            'is_promoted' => false,
            'status' => 'approved',
        ]);

        Review::create([
            'spot_id' => $spot->id,
            'user_id' => $user->id,
            'rating' => 5,
            'comment' => 'Mantap sekali!',
        ]);
    }

    // 1. Cold cache load on /jelajah: should use eager loading (<= 10 queries total, never N+1)
    DB::enableQueryLog();
    $response = $this->get('/jelajah');
    $coldQueries = count(DB::getQueryLog());
    DB::flushQueryLog();

    $response->assertStatus(200);
    expect($coldQueries)->toBeLessThanOrEqual(10);

    // 2. Warm cache load on /jelajah: catalog comes straight from cache (0 spot/review queries)
    $warmResponse = $this->get('/jelajah');
    $warmQueries = collect(DB::getQueryLog())
        ->pluck('query')
        ->filter(fn (string $sql) => str_contains($sql, 'culinary_spots') || str_contains($sql, 'reviews'));
    DB::flushQueryLog();

    $warmResponse->assertStatus(200);
    expect($warmQueries)->toBeEmpty();

    // 3. Content mutation automatically invalidates both Landing (/) and Explorer (/jelajah) caches
    $firstSpot = CulinarySpot::firstOrFail();
    $firstSpot->update(['name' => 'Soto Legendaris Pembaruan Konten']);

    $landingResponse = $this->get('/');
    $landingResponse->assertStatus(200);
    expect($landingResponse->getContent())->toContain('Soto Legendaris Pembaruan Konten');

    $explorerResponse = $this->get('/jelajah');
    $explorerResponse->assertStatus(200);
    expect($explorerResponse->getContent())->toContain('Soto Legendaris Pembaruan Konten');
});

test('landing and explorer work cleanly with database cache store and allowed_classes disabled', function () {
    config(['cache.default' => 'database']);

    $category = Category::create(['name' => 'Jajanan']);
    CulinarySpot::create([
        'name' => 'Lumpia Cache Test',
        'description' => 'Uji cache database.',
        'address' => 'Kota Semarang',
        'latitude' => -6.98,
        'longitude' => 110.42,
        'price' => 15000,
        'category_id' => $category->id,
        'is_promoted' => true,
        'status' => 'approved',
    ]);

    $this->get('/')->assertStatus(200);
    $secondLanding = $this->get('/');
    $secondLanding->assertStatus(200);
    expect($secondLanding->getContent())
        ->toContain('Lumpia Cache Test')
        ->not->toContain('__PHP_Incomplete_Class_Name');

    $this->get('/jelajah')->assertStatus(200);
    $secondExplorer = $this->get('/jelajah');
    $secondExplorer->assertStatus(200);
    expect($secondExplorer->getContent())
        ->toContain('Lumpia Cache Test')
        ->not->toContain('__PHP_Incomplete_Class_Name');
});
