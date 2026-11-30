<?php

namespace Tests\Feature;

use App\Models\ActivityLog;
use App\Models\Category;
use App\Models\CulinarySpot;
use App\Models\Tag;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class SpotCreationTest extends TestCase
{
    use RefreshDatabase;

    public function test_merchant_can_create_shop_with_opening_hours_and_contact_phone(): void
    {
        $merchant = User::factory()->create(['role' => 'merchant']);
        $category = Category::create(['name' => 'Soto & Sup']);
        $regionTag = Tag::create(['name' => 'Kota Semarang', 'slug' => 'kota-semarang']);
        $attrTag = Tag::create(['name' => 'Halal', 'slug' => 'halal']);

        $response = $this->actingAs($merchant)->post('/merchant/shop', [
            'name' => 'Warung Soto Baru Semarang',
            'description' => 'Soto ayam kampung kuah bening gurih khas Semarang.',
            'category_id' => $category->id,
            'latitude' => -6.9932,
            'longitude' => 110.4203,
            'price' => 25000,
            'address' => 'Jl. Pandanaran No. 12',
            'operating_hours' => '08:00 - 21:00 WIB',
            'phone' => '6281234567890',
            'tags' => [$regionTag->id, $attrTag->id],
        ]);

        $response->assertRedirect(route('merchant.shops'));

        $spot = CulinarySpot::where('name', 'Warung Soto Baru Semarang')->first();
        $this->assertNotNull($spot);
        $this->assertSame('08:00 - 21:00 WIB', $spot->opening_hours);
        $this->assertSame('6281234567890', $spot->contact_phone);
        $this->assertSame('pending', $spot->status);
        $this->assertEqualsCanonicalizing([$regionTag->id, $attrTag->id], $spot->tags()->pluck('tags.id')->all());
        $this->assertDatabaseHas('activity_logs', [
            'user_id' => $merchant->id,
            'action' => 'spot.created',
            'subject_id' => $spot->id,
        ]);
    }

    public function test_admin_can_submit_spot_with_menu_items_and_logs_activity(): void
    {
        $admin = User::factory()->create(['role' => 'admin']);
        $category = Category::create(['name' => 'Gudeg']);
        $regionTag = Tag::create(['name' => 'Yogyakarta', 'slug' => 'yogyakarta']);

        $response = $this->actingAs($admin)->post('/spot/submit', [
            'name' => 'Gudeg Yu Djum Admin',
            'description' => 'Gudeg legendaris dengan krecek pedas manis.',
            'category_id' => $category->id,
            'address' => 'Jl. Wijilan, Yogyakarta',
            'latitude' => -7.8045,
            'longitude' => 110.3665,
            'price' => 30000,
            'opening_hours' => '07:00 - 22:00 WIB',
            'contact_phone' => '6281999888777',
            'menu_items' => [
                ['name' => 'Nasi Gudeg Krecek', 'price' => '30000', 'original_price' => '35000', 'badge' => 'Best Seller', 'desc' => 'Lengkap ayam suwir'],
            ],
            'tags' => [$regionTag->id],
        ]);

        $spot = CulinarySpot::where('name', 'Gudeg Yu Djum Admin')->first();
        $this->assertNotNull($spot);
        $response->assertRedirect('/spot/' . $spot->id);
        $this->assertSame('approved', $spot->status);
        $this->assertCount(1, $spot->menu_items);
        $this->assertSame('Nasi Gudeg Krecek', $spot->menu_items[0]['name']);
        $this->assertDatabaseHas('activity_logs', [
            'user_id' => $admin->id,
            'action' => 'spot.created_admin',
            'subject_id' => $spot->id,
        ]);
    }

    public function test_rejected_spot_is_hidden_from_public_and_logged_for_admin_and_merchant(): void
    {
        $admin = User::factory()->create(['role' => 'admin']);
        $merchant = User::factory()->create(['role' => 'merchant']);
        $category = Category::create(['name' => 'Mie']);

        $spot = CulinarySpot::create([
            'owner_id' => $merchant->id,
            'submitted_by' => $merchant->id,
            'category_id' => $category->id,
            'name' => 'Mie Uji Coba',
            'description' => 'Deskripsi uji coba.',
            'latitude' => -6.99,
            'longitude' => 110.42,
            'price' => 15000,
            'status' => 'pending',
        ]);

        $this->actingAs($admin)->post("/admin/spots/{$spot->id}/reject")->assertRedirect();

        $spot->refresh();
        $this->assertSame('rejected', $spot->status);

        // Public guest & merchant cannot view rejected spot publicly
        auth()->logout();
        $this->get("/spot/{$spot->id}")->assertNotFound();
        $this->actingAs($merchant)->get("/spot/{$spot->id}")->assertNotFound();

        // Activity log exists and both Admin & Merchant log pages load cleanly
        $this->assertTrue(
            ActivityLog::where('action', 'spot.rejected')
                ->where('target_user_id', $merchant->id)
                ->exists()
        );
        $this->assertDatabaseHas('notifications', [
            'notifiable_id' => $merchant->id,
        ]);
        $this->actingAs($merchant)->get('/merchant/logs')->assertOk();
        $this->actingAs($admin)->get('/admin/dashboard?tab=logs')->assertOk();
    }
}
