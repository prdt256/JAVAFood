<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\CulinarySpot;
use App\Models\Transaction;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Str;
use Tests\TestCase;

class TelegramNotificationTest extends TestCase
{
    use RefreshDatabase;

    public function test_telegram_notification_is_sent_on_successful_payment(): void
    {
        Http::fake([
            'https://api.telegram.org/*' => Http::response(['ok' => true], 200),
        ]);

        config([
            'services.telegram.bot_token' => 'mock_bot_token',
            'services.telegram.chat_id' => 'mock_chat_id',
        ]);

        $admin = User::factory()->create(['role' => 'admin', 'name' => 'Admin JAVAFood']);
        $merchant = User::factory()->create(['role' => 'merchant']);
        $category = Category::create(['name' => 'Restoran']);
        $spot = CulinarySpot::create([
            'name' => 'Lumpia Special',
            'latitude' => -6.9822,
            'longitude' => 110.4091,
            'price' => 25000,
            'category_id' => $category->id,
            'is_promoted' => false,
            'status' => 'approved',
        ]);

        $transaction = Transaction::create([
            'user_id' => $merchant->id,
            'spot_id' => $spot->id,
            'type' => 'spot_promotion',
            'package_key' => 'premium',
            'package_name' => 'Promosi Gold (15 Hari)',
            'order_id' => 'JF-TESTING',
            'status' => 'pending',
            'amount' => 150000,
        ]);

        $response = $this->actingAs($admin)->post("/admin/transactions/{$transaction->id}/approve");
        $response->assertRedirect();

        Http::assertSent(function ($request) {
            return Str::startsWith($request->url(), 'https://api.telegram.org/botmock_bot_token/sendMessage')
                && $request['chat_id'] === 'mock_chat_id'
                && str_contains($request['text'], 'JF-TESTING')
                && str_contains($request['text'], 'Lumpia Special')
                && str_contains($request['text'], 'Rp 150.000');
        });
    }
}
