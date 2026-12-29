<?php

use App\Mail\TransactionReceiptMail;
use App\Models\Category;
use App\Models\CulinarySpot;
use App\Models\Transaction;
use App\Models\User;
use App\Support\TransactionApprovalService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Mail;

uses(RefreshDatabase::class);

test('approving spot promotion sends a single official HTML receipt email with spot details', function () {
    Mail::fake();

    $admin = User::factory()->create(['role' => 'admin']);
    $merchant = User::factory()->create([
        'role' => 'merchant',
        'email' => 'mitra@javafood.my.id',
    ]);
    $category = Category::create(['name' => 'Lumpia']);
    $spot = CulinarySpot::create([
        'name' => 'Lumpia Gang Lombok',
        'latitude' => -6.97,
        'longitude' => 110.42,
        'price' => 25000,
        'category_id' => $category->id,
        'owner_id' => $merchant->id,
        'is_promoted' => false,
        'status' => 'approved',
    ]);

    $tx = Transaction::create([
        'user_id' => $merchant->id,
        'spot_id' => $spot->id,
        'type' => 'spot_promotion',
        'package_key' => 'premium',
        'package_name' => 'Promosi Gold (15 Hari)',
        'order_id' => 'JF-PRM-TEST0001',
        'status' => 'pending',
        'amount' => 150000,
        'payment_method' => 'Transfer Bank BCA',
    ]);

    TransactionApprovalService::approve($tx, $admin);

    Mail::assertSent(TransactionReceiptMail::class, 1);
    Mail::assertSent(TransactionReceiptMail::class, function (TransactionReceiptMail $mail) use ($merchant) {
        $html = $mail->render();

        return $mail->hasTo($merchant->email)
            && $mail->orderId === 'JF-PRM-TEST0001'
            && $mail->spotName === 'Lumpia Gang Lombok'
            && str_contains($html, 'JF-PRM-TEST0001')
            && str_contains($html, 'Lumpia Gang Lombok')
            && str_contains($html, 'Rp 150.000')
            && str_contains($html, 'Disetujui Admin JAVAFood');
    });
});

test('approving membership via midtrans sends official receipt email with expiry date', function () {
    Mail::fake();

    $user = User::factory()->create([
        'role' => 'user',
        'email' => 'penikmat@javafood.my.id',
        'subscription_tier' => 'free',
    ]);

    $tx = Transaction::create([
        'user_id' => $user->id,
        'type' => 'membership',
        'package_key' => 'food_quarterly',
        'package_name' => 'Paket Penikmat 3 Bulan',
        'duration_months' => 3,
        'order_id' => 'JF-MBR-TEST0002',
        'status' => 'pending',
        'amount' => 29000,
        'payment_method' => 'Midtrans (QRIS)',
    ]);

    TransactionApprovalService::approve($tx, null, 'Terverifikasi otomatis oleh Midtrans (qris).');

    expect($user->fresh()->subscription_tier)->toBe('paid');

    Mail::assertSent(TransactionReceiptMail::class, 1);
    Mail::assertSent(TransactionReceiptMail::class, function (TransactionReceiptMail $mail) use ($user) {
        $html = $mail->render();

        return $mail->hasTo($user->email)
            && $mail->isMembership === true
            && $mail->expiresAtFormatted !== null
            && str_contains($html, 'JF-MBR-TEST0002')
            && str_contains($html, 'Rp 29.000')
            && str_contains($html, 'Terverifikasi Otomatis via Midtrans');
    });
});

test('mail transport failure never rolls back transaction approval or entitlement activation', function () {
    Mail::shouldReceive('to')->once()->andThrow(new RuntimeException('SMTP/Resend timeout'));

    $user = User::factory()->create([
        'role' => 'user',
        'email' => 'resilient@javafood.my.id',
        'subscription_tier' => 'free',
    ]);

    $tx = Transaction::create([
        'user_id' => $user->id,
        'type' => 'membership',
        'package_key' => 'food_monthly',
        'package_name' => 'Paket Penikmat Bulanan',
        'duration_months' => 1,
        'order_id' => 'JF-MBR-RESILIENT',
        'status' => 'pending',
        'amount' => 12000,
        'payment_method' => 'Midtrans (GOPAY)',
    ]);

    TransactionApprovalService::approve($tx, null);

    expect($tx->fresh()->status)->toBe('paid')
        ->and($user->fresh()->subscription_tier)->toBe('paid')
        ->and($user->fresh()->subscription_plan)->toBe('food_monthly');
});

test('owner can resend receipt for paid transaction while others and pending transactions are blocked', function () {
    Mail::fake();

    $owner = User::factory()->create(['role' => 'user', 'email' => 'owner@javafood.my.id']);
    $otherUser = User::factory()->create(['role' => 'user', 'email' => 'other@javafood.my.id']);

    $paidTx = Transaction::create([
        'user_id' => $owner->id,
        'type' => 'membership',
        'package_key' => 'food_monthly',
        'package_name' => 'Paket Penikmat Bulanan',
        'order_id' => 'JF-MBR-PAID001',
        'status' => 'paid',
        'amount' => 12000,
        'payment_method' => 'Midtrans (QRIS)',
        'paid_at' => now(),
    ]);

    $pendingTx = Transaction::create([
        'user_id' => $owner->id,
        'type' => 'membership',
        'package_key' => 'food_monthly',
        'package_name' => 'Paket Penikmat Bulanan',
        'order_id' => 'JF-MBR-PEND001',
        'status' => 'pending',
        'amount' => 12000,
        'payment_method' => 'Transfer Bank BCA',
    ]);

    // Other user cannot resend someone else's receipt
    $this->actingAs($otherUser)
        ->postJson("/transactions/{$paidTx->order_id}/resend-receipt")
        ->assertStatus(403);

    // Owner cannot resend a pending transaction
    $this->actingAs($owner)
        ->postJson("/transactions/{$pendingTx->order_id}/resend-receipt")
        ->assertStatus(422);

    // Owner successfully resends paid receipt
    $this->actingAs($owner)
        ->postJson("/transactions/{$paidTx->order_id}/resend-receipt")
        ->assertOk()
        ->assertJson(['success' => true]);

    Mail::assertSent(TransactionReceiptMail::class, function (TransactionReceiptMail $mail) use ($owner) {
        return $mail->hasTo($owner->email)
            && $mail->isResend === true
            && str_starts_with($mail->envelope()->subject, '[Salinan] ');
    });
});

test('artisan javafood:test-mail sends a sample transaction receipt', function () {
    Mail::fake();

    $this->artisan('javafood:test-mail', ['email' => 'uji@javafood.my.id'])
        ->assertExitCode(0);

    Mail::assertSent(TransactionReceiptMail::class, function (TransactionReceiptMail $mail) {
        return $mail->hasTo('uji@javafood.my.id');
    });
});
