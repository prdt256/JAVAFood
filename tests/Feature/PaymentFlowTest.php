<?php

use App\Models\Category;
use App\Models\CulinarySpot;
use App\Models\Favorite;
use App\Models\Transaction;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;

uses(RefreshDatabase::class);

test('merchant spot promotion stays pending until approved by admin', function () {
    $admin = User::factory()->create(['role' => 'admin']);
    $merchant = User::factory()->create(['role' => 'merchant']);
    $category = Category::create(['name' => 'Soto']);
    $spot = CulinarySpot::create([
        'name' => 'Toko Test Promosi',
        'latitude' => -6.98,
        'longitude' => 110.42,
        'price' => 35000,
        'category_id' => $category->id,
        'owner_id' => $merchant->id,
        'is_promoted' => false,
        'status' => 'approved',
    ]);

    $response = $this->actingAs($merchant)->post('/transactions', [
        'spot_id' => $spot->id,
        'package' => 'premium',
        'payment_method' => 'Transfer Bank BCA',
        'sender_note' => 'a.n. Pak Merchant',
    ]);

    $response->assertRedirect('/merchant/payments');

    $tx = Transaction::where('user_id', $merchant->id)->first();
    expect($tx)->not->toBeNull()
        ->and($tx->type)->toBe('spot_promotion')
        ->and($tx->status)->toBe('pending')
        ->and((int) $tx->amount)->toBe(150000)
        ->and($spot->fresh()->is_promoted)->toBeFalse();

    // Merchant cannot approve their own payment
    $this->actingAs($merchant)
        ->post("/admin/transactions/{$tx->id}/approve")
        ->assertStatus(403);

    // Admin approves the payment -> spot immediately becomes promoted
    $this->actingAs($admin)
        ->post("/admin/transactions/{$tx->id}/approve")
        ->assertRedirect();

    expect($tx->fresh()->status)->toBe('paid')
        ->and($tx->fresh()->approved_by)->toBe($admin->id)
        ->and($spot->fresh()->is_promoted)->toBeTrue();
});

test('paid membership subscription stays pending until approved by admin', function () {
    $admin = User::factory()->create(['role' => 'admin']);
    $merchant = User::factory()->create([
        'role' => 'merchant',
        'subscription_tier' => 'free',
        'subscription_plan' => null,
    ]);

    $this->actingAs($merchant)
        ->post('/membership/subscribe', [
            'plan' => 'juragan_quarterly',
            'payment_method' => 'QRIS Manual JAVAFood',
            'sender_note' => 'a.n. Budi Merchant',
        ])
        ->assertRedirect();

    $tx = Transaction::where('user_id', $merchant->id)->where('type', 'membership')->first();
    expect($tx)->not->toBeNull()
        ->and($tx->status)->toBe('pending')
        ->and((int) $tx->amount)->toBe(69000)
        ->and($merchant->fresh()->subscription_tier)->toBe('free');

    // Admin approves -> merchant tier activates for 3 months
    $this->actingAs($admin)
        ->post("/admin/transactions/{$tx->id}/approve")
        ->assertRedirect();

    $freshMerchant = $merchant->fresh();
    expect($tx->fresh()->status)->toBe('paid')
        ->and($freshMerchant->subscription_tier)->toBe('paid')
        ->and($freshMerchant->subscription_plan)->toBe('juragan_quarterly')
        ->and($freshMerchant->subscription_streak_months)->toBe(3);
});

test('admin can reject a pending transaction and keep service inactive', function () {
    $admin = User::factory()->create(['role' => 'admin']);
    $merchant = User::factory()->create([
        'role' => 'merchant',
        'subscription_tier' => 'free',
    ]);

    $this->actingAs($merchant)->post('/membership/subscribe', [
        'plan' => 'ningrat_monthly',
        'payment_method' => 'Transfer Bank Mandiri',
    ]);

    $tx = Transaction::where('user_id', $merchant->id)->firstOrFail();

    $this->actingAs($admin)
        ->post("/admin/transactions/{$tx->id}/reject", [
            'reason' => 'Nominal transfer belum masuk',
        ])
        ->assertRedirect();

    expect($tx->fresh()->status)->toBe('rejected')
        ->and($tx->fresh()->admin_note)->toBe('Nominal transfer belum masuk')
        ->and($merchant->fresh()->subscription_tier)->toBe('free');
});

test('regular user can subscribe to affordable food plans and activate via admin approval', function () {
    $admin = User::factory()->create(['role' => 'admin']);
    $user = User::factory()->create([
        'role' => 'user',
        'subscription_tier' => 'free',
        'subscription_plan' => null,
    ]);

    $this->actingAs($user)
        ->post('/membership/subscribe', [
            'plan' => 'food_monthly',
            'payment_method' => 'Transfer Bank BCA',
            'sender_note' => 'a.n. Penikmat Kuliner',
        ])
        ->assertRedirect();

    $tx = Transaction::where('user_id', $user->id)->where('type', 'membership')->firstOrFail();
    expect($tx->status)->toBe('pending')
        ->and((int) $tx->amount)->toBe(12000)
        ->and($user->fresh()->subscription_tier)->toBe('free');

    $this->actingAs($admin)
        ->post("/admin/transactions/{$tx->id}/approve")
        ->assertRedirect();

    $freshUser = $user->fresh();
    expect($tx->fresh()->status)->toBe('paid')
        ->and($freshUser->subscription_tier)->toBe('paid')
        ->and($freshUser->subscription_plan)->toBe('food_monthly')
        ->and($freshUser->subscription_streak_months)->toBe(1);
});

test('favorite folders require paid membership or admin super access', function () {
    $category = Category::create(['name' => 'Gudeg']);
    $spot = CulinarySpot::create([
        'name' => 'Gudeg Yu Djum',
        'latitude' => -7.78,
        'longitude' => 110.37,
        'price' => 30000,
        'category_id' => $category->id,
        'status' => 'approved',
    ]);

    $freeUser = User::factory()->create([
        'role' => 'user',
        'subscription_tier' => 'free',
    ]);
    Favorite::create([
        'user_id' => $freeUser->id,
        'culinary_spot_id' => $spot->id,
    ]);

    $this->actingAs($freeUser)
        ->put("/favorites/{$spot->id}/folder", ['folder_name' => 'List Bukber'])
        ->assertStatus(403);

    $paidUser = User::factory()->create([
        'role' => 'user',
        'subscription_tier' => 'paid',
        'subscription_plan' => 'food_quarterly',
    ]);
    Favorite::create([
        'user_id' => $paidUser->id,
        'culinary_spot_id' => $spot->id,
    ]);

    $this->actingAs($paidUser)
        ->put("/favorites/{$spot->id}/folder", ['folder_name' => 'List Bukber'])
        ->assertRedirect();

    expect(Favorite::where('user_id', $paidUser->id)->firstOrFail()->folder_name)->toBe('List Bukber');

    // Admin has super access even when subscription_tier is still 'free'
    $admin = User::factory()->create([
        'role' => 'admin',
        'subscription_tier' => 'free',
    ]);
    Favorite::create([
        'user_id' => $admin->id,
        'culinary_spot_id' => $spot->id,
    ]);

    $this->actingAs($admin)
        ->put("/favorites/{$spot->id}/folder", ['folder_name' => 'Kurasi Tim Admin'])
        ->assertRedirect();

    expect(Favorite::where('user_id', $admin->id)->firstOrFail()->folder_name)->toBe('Kurasi Tim Admin');
});

test('membership page loads cleanly for guest, user, merchant, and admin', function () {
    $this->get('/membership')->assertOk();

    foreach (['user', 'merchant', 'admin'] as $role) {
        $account = User::factory()->create(['role' => $role]);
        $this->actingAs($account)->get('/membership')->assertOk();
    }
});

test('role boundaries block cross-role membership subscriptions and merchant-only actions', function () {
    $admin = User::factory()->create(['role' => 'admin']);
    $regularUser = User::factory()->create([
        'role' => 'user',
        'subscription_tier' => 'paid',
        'subscription_plan' => 'food_yearly',
    ]);
    $merchant = User::factory()->create([
        'role' => 'merchant',
        'subscription_tier' => 'paid',
        'subscription_plan' => 'ningrat_monthly',
    ]);

    $category = Category::create(['name' => 'Sate']);
    $spot = CulinarySpot::create([
        'name' => 'Sate Ayam Test',
        'latitude' => -7.0,
        'longitude' => 110.4,
        'price' => 25000,
        'category_id' => $category->id,
        'owner_id' => $merchant->id,
        'status' => 'approved',
    ]);

    // Regular user cannot subscribe to merchant plans
    foreach (['ningrat_monthly', 'juragan_quarterly', 'sultan_yearly'] as $merchantPlan) {
        $this->actingAs($regularUser)
            ->post('/membership/subscribe', ['plan' => $merchantPlan])
            ->assertStatus(403);
    }

    // Merchant cannot subscribe to consumer food plans
    foreach (['food_monthly', 'food_quarterly', 'food_yearly'] as $consumerPlan) {
        $this->actingAs($merchant)
            ->post('/membership/subscribe', ['plan' => $consumerPlan])
            ->assertStatus(403);
    }

    // Regular user cannot claim merchant Buah Tangan, submit Sultan store audit, or promote spots
    $this->actingAs($regularUser)
        ->post('/membership/claim-buah-tangan', [
            'item_id' => 'bt-semarang-hampers',
            'item_name' => 'Hampers',
            'recipient_name' => 'Budi',
            'phone' => '08123',
            'address' => 'Semarang',
            'delivery_method' => 'delivery',
        ])
        ->assertStatus(403);

    $this->actingAs($regularUser)
        ->post('/support/messages', [
            'topic' => 'Audit Toko VIP Sultan',
            'message' => 'Tolong audit toko saya',
        ])
        ->assertStatus(403);

    $this->actingAs($regularUser)
        ->post('/transactions', [
            'spot_id' => $spot->id,
            'package' => 'basic',
        ])
        ->assertStatus(403);

    // Merchant without Sultan plan cannot submit Sultan store audit
    $this->actingAs($merchant)
        ->post('/support/messages', [
            'topic' => 'Audit Toko VIP Sultan',
            'message' => 'Coba audit VIP',
        ])
        ->assertStatus(403);

    // Admin updating a user's role automatically aligns their active subscription_plan
    $legacyMismatch = User::factory()->create([
        'role' => 'user',
        'subscription_tier' => 'paid',
        'subscription_plan' => 'sultan_yearly',
    ]);
    $this->actingAs($admin)
        ->put("/admin/users/{$legacyMismatch->id}/role", ['role' => 'user'])
        ->assertRedirect();
    expect($legacyMismatch->fresh()->subscription_plan)->toBe('food_yearly');

    $this->actingAs($admin)
        ->put("/admin/users/{$legacyMismatch->id}/role", ['role' => 'merchant'])
        ->assertRedirect();
    expect($legacyMismatch->fresh()->subscription_plan)->toBe('sultan_yearly');
});

test('midtrans snap creates token and webhook settlement activates spot promotion and membership', function () {
    config([
        'services.midtrans.server_key' => 'SB-Mid-server-test-key-123',
        'services.midtrans.client_key' => 'SB-Mid-client-test-key-123',
        'services.midtrans.is_production' => false,
    ]);

    Http::fake([
        'app.sandbox.midtrans.com/snap/v1/transactions' => Http::response([
            'token' => 'snap-token-demo-001',
            'redirect_url' => 'https://app.sandbox.midtrans.com/snap/v2/vtweb/snap-token-demo-001',
        ], 201),
        'api.sandbox.midtrans.com/v2/*/status' => Http::response([
            'transaction_status' => 'settlement',
            'payment_type' => 'qris',
        ], 200),
    ]);

    $merchant = User::factory()->create(['role' => 'merchant', 'subscription_tier' => 'free']);
    $category = Category::create(['name' => 'Soto']);
    $spot = CulinarySpot::create([
        'name' => 'Soto Midtrans Test',
        'latitude' => -6.98,
        'longitude' => 110.42,
        'price' => 25000,
        'category_id' => $category->id,
        'owner_id' => $merchant->id,
        'is_promoted' => false,
        'status' => 'approved',
    ]);

    // 1. Spot Promotion via Midtrans Snap returns token
    $promoRes = $this->actingAs($merchant)->postJson('/transactions', [
        'spot_id' => $spot->id,
        'package' => 'basic',
        'payment_method' => 'Midtrans Snap',
    ]);
    $promoRes->assertOk()->assertJson([
        'success' => true,
        'snap_token' => 'snap-token-demo-001',
    ]);
    $promoOrderId = $promoRes->json('order_id');

    // Invalid webhook signature is rejected with 403
    $this->postJson('/api/webhook/payment/midtrans', [
        'order_id' => $promoOrderId,
        'status_code' => '200',
        'gross_amount' => '50000.00',
        'signature_key' => 'invalid-signature',
        'transaction_status' => 'settlement',
    ])->assertStatus(403);

    // Valid SHA-512 webhook signature settles and promotes the spot immediately
    $validSignature = hash('sha512', $promoOrderId . '200' . '50000.00' . 'SB-Mid-server-test-key-123');
    $this->postJson('/api/webhook/payment/midtrans', [
        'order_id' => $promoOrderId,
        'status_code' => '200',
        'gross_amount' => '50000.00',
        'signature_key' => $validSignature,
        'transaction_status' => 'settlement',
        'payment_type' => 'qris',
    ])->assertOk()->assertJson(['status' => 'paid']);

    expect($spot->fresh()->is_promoted)->toBeTrue();

    // 2. Membership via Midtrans Snap + active status verification
    $mbrRes = $this->actingAs($merchant)->postJson('/membership/subscribe', [
        'plan' => 'ningrat_monthly',
        'payment_method' => 'Midtrans Snap',
    ]);
    $mbrRes->assertOk()->assertJson([
        'success' => true,
        'snap_token' => 'snap-token-demo-001',
    ]);
    $mbrOrderId = $mbrRes->json('order_id');

    $this->actingAs($merchant)
        ->postJson("/payments/{$mbrOrderId}/verify-midtrans")
        ->assertOk()
        ->assertJson(['status' => 'paid']);

    expect($merchant->fresh()->subscription_tier)->toBe('paid')
        ->and($merchant->fresh()->subscription_plan)->toBe('ningrat_monthly');
});

test('midtrans snap forwards MIDTRANS_ENABLED_PAYMENTS when configured', function () {
    config([
        'services.midtrans.server_key' => 'SB-Mid-server-test-key-123',
        'services.midtrans.client_key' => 'SB-Mid-client-test-key-123',
        'services.midtrans.is_production' => false,
        'services.midtrans.enabled_payments' => 'other_qris, gopay, bca_va',
    ]);

    Http::fake([
        'app.sandbox.midtrans.com/snap/v1/transactions' => Http::response([
            'token' => 'snap-token-filtered-001',
        ], 201),
    ]);

    $user = User::factory()->create(['role' => 'user']);

    $this->actingAs($user)
        ->postJson('/membership/subscribe', [
            'plan' => 'food_monthly',
            'payment_method' => 'Midtrans Snap',
        ])
        ->assertOk()
        ->assertJson(['snap_token' => 'snap-token-filtered-001']);

    Http::assertSent(function ($request) {
        return str_contains($request->url(), '/snap/v1/transactions')
            && $request['enabled_payments'] === ['other_qris', 'gopay', 'bca_va'];
    });
});
