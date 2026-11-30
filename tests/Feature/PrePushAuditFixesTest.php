<?php

namespace Tests\Feature;

use App\Models\ActivityLog;
use App\Models\Category;
use App\Models\CulinarySpot;
use App\Models\Tag;
use App\Models\User;
use App\Support\CatalogCache;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class PrePushAuditFixesTest extends TestCase
{
    use RefreshDatabase;

    public function test_admin_legacy_store_excludes_tags_column_and_syncs_pivot(): void
    {
        $admin = User::factory()->create(['role' => 'admin']);
        $category = Category::create(['name' => 'Bakso']);
        $tag = Tag::create(['name' => 'Halal', 'slug' => 'halal']);

        $response = $this->actingAs($admin)->post('/admin/spots', [
            'name' => 'Bakso Pak Kumis',
            'description' => 'Bakso urat kuah kaldu sapi.',
            'category_id' => $category->id,
            'latitude' => -6.99,
            'longitude' => 110.42,
            'price' => 20000,
            'tags' => [$tag->id],
        ]);

        $response->assertRedirect();
        $spot = CulinarySpot::where('name', 'Bakso Pak Kumis')->first();
        $this->assertNotNull($spot);
        $this->assertSame([$tag->id], $spot->tags()->pluck('tags.id')->all());
    }

    public function test_spot_api_blocks_regular_user_creation_and_hides_rejected_spots(): void
    {
        $user = User::factory()->create(['role' => 'user']);
        $merchant = User::factory()->create(['role' => 'merchant']);
        $category = Category::create(['name' => 'Sate']);

        $rejectedSpot = CulinarySpot::create([
            'owner_id' => $merchant->id,
            'category_id' => $category->id,
            'name' => 'Sate Ditolak',
            'description' => 'Tidak layak',
            'latitude' => -6.99,
            'longitude' => 110.42,
            'price' => 25000,
            'status' => 'rejected',
        ]);

        Sanctum::actingAs($user);

        // Regular user cannot create via API
        $this->postJson('/api/spots', [
            'name' => 'Sate Liar',
            'description' => 'Coba bypass',
            'address' => 'Jl. Coba',
            'latitude' => -6.99,
            'longitude' => 110.42,
            'category_id' => $category->id,
            'price' => 20000,
        ])->assertForbidden();

        // Rejected spot is hidden from API show & index
        $this->getJson("/api/spots/{$rejectedSpot->id}")->assertNotFound();
        $this->getJson('/api/spots')->assertOk()->assertJsonMissing(['name' => 'Sate Ditolak']);

        // Merchant creating via API gets pending status
        Sanctum::actingAs($merchant);
        $this->postJson('/api/spots', [
            'name' => 'Sate Merchant API',
            'description' => 'Sate kambing muda.',
            'address' => 'Jl. Pandanaran',
            'latitude' => -6.99,
            'longitude' => 110.42,
            'category_id' => $category->id,
            'price' => 35000,
        ])->assertCreated()->assertJsonPath('data.status', 'pending');
    }

    public function test_merchant_cannot_promote_another_merchants_spot(): void
    {
        $merchantA = User::factory()->create(['role' => 'merchant']);
        $merchantB = User::factory()->create(['role' => 'merchant']);
        $category = Category::create(['name' => 'Lumpia']);

        $spotOfA = CulinarySpot::create([
            'owner_id' => $merchantA->id,
            'category_id' => $category->id,
            'name' => 'Lumpia A',
            'description' => 'Lumpia milik A',
            'latitude' => -6.99,
            'longitude' => 110.42,
            'price' => 18000,
            'status' => 'approved',
        ]);

        $this->actingAs($merchantB)->post('/transactions', [
            'spot_id' => $spotOfA->id,
            'package' => 'basic',
        ])->assertForbidden();
    }

    public function test_category_and_tag_admin_actions_bump_cache_and_record_activity_log(): void
    {
        $admin = User::factory()->create(['role' => 'admin']);
        $vBefore = CatalogCache::version();

        $this->actingAs($admin)->post('/admin/categories', ['name' => 'Kategori Tes Audit'])->assertRedirect();
        $this->assertNotSame($vBefore, CatalogCache::version());
        $this->assertTrue(ActivityLog::where('action', 'category.created')->exists());

        $vAfterCat = CatalogCache::version();
        $this->actingAs($admin)->post('/admin/tags', ['name' => 'Tag Tes Audit'])->assertRedirect();
        $this->assertNotSame($vAfterCat, CatalogCache::version());
        $this->assertTrue(ActivityLog::where('action', 'tag.created')->exists());
    }

    public function test_user_avatar_url_uses_relative_storage_path(): void
    {
        $user = User::factory()->create(['avatar' => 'avatars/demo.png']);
        $this->assertSame('/storage/avatars/demo.png', $user->avatar_url);
    }
}
