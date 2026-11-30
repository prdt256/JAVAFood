<?php

use App\Models\Category;
use App\Models\CulinarySpot;
use App\Models\Review;
use App\Models\SupportMessage;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;

uses(RefreshDatabase::class);

test('option b landing limits featured spots to 8, provides marquee spots up to 16, and redirects search queries to jelajah', function () {
    $category = Category::create(['name' => 'Soto']);
    foreach (range(1, 20) as $i) {
        CulinarySpot::create([
            'name' => "Spot Kuliner {$i}",
            'description' => 'Cerita warisan.',
            'address' => 'Semarang',
            'latitude' => -6.98,
            'longitude' => 110.42,
            'price' => 20000,
            'category_id' => $category->id,
            'is_promoted' => $i <= 4,
            'status' => 'approved',
        ]);
    }

    $home = $this->get('/');
    $home->assertStatus(200);
    expect($home->getContent())
        ->toContain('Spot Kuliner 1')
        ->not->toContain('Spot Kuliner 20')
        ->not->toContain('__PHP_Incomplete_Class_Name');

    preg_match('/data-page="([^"]+)"/', $home->getContent(), $matches);
    expect($matches)->not->toBeEmpty();
    $pageData = json_decode(html_entity_decode($matches[1], ENT_QUOTES), true);
    expect($pageData['props']['featuredSpots'])->toHaveCount(8)
        ->and($pageData['props']['marqueeSpots'])->toHaveCount(16);

    // Jelajah & Profile pages render cleanly with promoted spots and support messages
    $jelajah = $this->get('/jelajah');
    $jelajah->assertStatus(200);
    expect($jelajah->getContent())->not->toContain('__PHP_Incomplete_Class_Name');

    $user = User::factory()->create(['role' => 'user']);
    $profile = $this->actingAs($user)->get('/profile');
    $profile->assertStatus(200);

    // Legacy /?search=... redirects to /jelajah?search=...
    $this->get('/?search=soto')->assertRedirect('/jelajah?search=soto');
});

test('legacy orders route redirects authenticated users to favorites', function () {
    $user = User::factory()->create(['role' => 'user']);
    $this->actingAs($user)->get('/orders')->assertRedirect('/favorites');
});

test('strict 3-role boundaries enforce shop ownership on replies and grant admin console powers', function () {
    $admin = User::factory()->create(['role' => 'admin']);
    $ownerMerchant = User::factory()->create(['role' => 'merchant']);
    $otherMerchant = User::factory()->create(['role' => 'merchant']);
    $regularUser = User::factory()->create(['role' => 'user']);

    $category = Category::create(['name' => 'Sate']);
    $spot = CulinarySpot::create([
        'name' => 'Sate Kambing Pak Owner',
        'description' => 'Empuk tanpa bau.',
        'address' => 'Tegal',
        'latitude' => -6.86,
        'longitude' => 109.14,
        'price' => 35000,
        'category_id' => $category->id,
        'owner_id' => $ownerMerchant->id,
        'is_promoted' => false,
        'status' => 'approved',
    ]);

    $review = Review::create([
        'spot_id' => $spot->id,
        'user_id' => $regularUser->id,
        'rating' => 5,
        'comment' => 'Dagingnya juara!',
        'is_verified' => true,
    ]);

    // Unrelated merchant CANNOT reply as owner to someone else's shop
    $this->actingAs($otherMerchant)
        ->post("/reviews/{$review->id}/reply", ['owner_reply' => 'Klaim palsu'])
        ->assertStatus(403);

    // True shop owner CAN reply
    $this->actingAs($ownerMerchant)
        ->post("/reviews/{$review->id}/reply", ['owner_reply' => 'Matur nuwun kunjungannya!'])
        ->assertRedirect();
    expect($review->fresh()->owner_reply)->toBe('Matur nuwun kunjungannya!');

    // Regular user CANNOT access Admin actions
    $this->actingAs($regularUser)
        ->put("/admin/users/{$regularUser->id}/role", ['role' => 'admin'])
        ->assertStatus(403);

    // Admin CAN promote user role, toggle Pilihan Jawa, assign shop owner, and reply to CS inbox
    $this->actingAs($admin)
        ->put("/admin/users/{$regularUser->id}/role", ['role' => 'merchant'])
        ->assertRedirect();
    expect($regularUser->fresh()->role)->toBe('merchant');

    $this->actingAs($admin)
        ->post("/admin/spots/{$spot->id}/toggle-promote")
        ->assertRedirect();
    expect($spot->fresh()->is_promoted)->toBeTrue();

    SupportMessage::create([
        'user_id' => $regularUser->id,
        'sender_type' => 'user',
        'topic' => 'Koordinasi CS Profil',
        'message' => 'Mohon bantu tautkan toko saya.',
    ]);

    $this->actingAs($admin)
        ->post("/admin/support/{$regularUser->id}/reply", [
            'message' => 'Siap, toko Anda sudah kami tautkan ke Studio Merchant!',
        ])
        ->assertRedirect();

    expect(
        SupportMessage::where('user_id', $regularUser->id)
            ->where('topic', 'Balasan Kurator / Admin')
            ->exists()
    )->toBeTrue();
});

