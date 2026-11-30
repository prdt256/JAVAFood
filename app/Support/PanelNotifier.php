<?php

namespace App\Support;

use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;

class PanelNotifier
{
    /**
     * Send a database notification to a single user.
     */
    public static function notifyUser(?int $userId, array $payload): void
    {
        if (! $userId) {
            return;
        }

        try {
            DB::table('notifications')->insert([
                'id' => (string) Str::uuid(),
                'type' => 'App\\Notifications\\PanelNotification',
                'notifiable_type' => 'App\\Models\\User',
                'notifiable_id' => $userId,
                'data' => json_encode($payload),
                'read_at' => null,
                'created_at' => now(),
                'updated_at' => now(),
            ]);
        } catch (\Throwable $e) {
            Log::warning('PanelNotifier::notifyUser failed: ' . $e->getMessage());
        }
    }

    /**
     * Send a database notification to all Admin users (optionally excluding the actor).
     */
    public static function notifyAdmins(array $payload, ?int $excludeUserId = null): void
    {
        try {
            $adminIds = User::where('role', 'admin')
                ->when($excludeUserId, fn ($q) => $q->where('id', '!=', $excludeUserId))
                ->pluck('id');

            if ($adminIds->isEmpty()) {
                return;
            }

            $now = now();
            $encoded = json_encode($payload);
            $rows = $adminIds->map(fn ($adminId) => [
                'id' => (string) Str::uuid(),
                'type' => 'App\\Notifications\\PanelNotification',
                'notifiable_type' => 'App\\Models\\User',
                'notifiable_id' => $adminId,
                'data' => $encoded,
                'read_at' => null,
                'created_at' => $now,
                'updated_at' => $now,
            ])->all();

            DB::table('notifications')->insert($rows);
        } catch (\Throwable $e) {
            Log::warning('PanelNotifier::notifyAdmins failed: ' . $e->getMessage());
        }
    }
}
