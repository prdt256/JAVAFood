<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;

class UserSeeder extends Seeder
{
    public function run(): void
    {
        DB::table('users')->insert([
            // Admin (default free tier unless upgraded in Profile)
            [
                'name' => 'Admin JAVAFood',
                'email' => 'admin@javafood.com',
                'role' => 'admin',
                'subscription_tier' => 'free',
                'subscription_plan' => null,
                'subscription_expires_at' => null,
                'subscription_streak_months' => 0,
                'password' => Hash::make('password'),
                'email_verified_at' => now(),
                'created_at' => now(),
                'updated_at' => now(),
            ],
            // Merchants
            [
                'name' => 'Pak Lumpia',
                'email' => 'merchant1@javafood.com',
                'role' => 'merchant',
                'subscription_tier' => 'free',
                'subscription_plan' => null,
                'subscription_expires_at' => null,
                'subscription_streak_months' => 0,
                'password' => Hash::make('password'),
                'email_verified_at' => now(),
                'created_at' => now(),
                'updated_at' => now(),
            ],
            [
                'name' => 'Bu Elrina',
                'email' => 'merchant2@javafood.com',
                'role' => 'merchant',
                'subscription_tier' => 'free',
                'subscription_plan' => null,
                'subscription_expires_at' => null,
                'subscription_streak_months' => 0,
                'password' => Hash::make('password'),
                'email_verified_at' => now(),
                'created_at' => now(),
                'updated_at' => now(),
            ],
            // Regular Users (All default to Free Tier!)
            [
                'name' => 'Budi Santoso',
                'email' => 'budi@example.com',
                'role' => 'user',
                'subscription_tier' => 'free',
                'subscription_plan' => null,
                'subscription_expires_at' => null,
                'subscription_streak_months' => 0,
                'password' => Hash::make('password'),
                'email_verified_at' => now(),
                'created_at' => now(),
                'updated_at' => now(),
            ],
            [
                'name' => 'Siti Aminah',
                'email' => 'siti@example.com',
                'role' => 'user',
                'subscription_tier' => 'free',
                'subscription_plan' => null,
                'subscription_expires_at' => null,
                'subscription_streak_months' => 0,
                'password' => Hash::make('password'),
                'email_verified_at' => now(),
                'created_at' => now(),
                'updated_at' => now(),
            ],
            [
                'name' => 'Andi Pratama',
                'email' => 'andi@example.com',
                'role' => 'user',
                'subscription_tier' => 'free',
                'subscription_plan' => null,
                'subscription_expires_at' => null,
                'subscription_streak_months' => 0,
                'password' => Hash::make('password'),
                'email_verified_at' => now(),
                'created_at' => now(),
                'updated_at' => now(),
            ],
            [
                'name' => 'Dewi Lestari',
                'email' => 'dewi@example.com',
                'role' => 'user',
                'subscription_tier' => 'free',
                'subscription_plan' => null,
                'subscription_expires_at' => null,
                'subscription_streak_months' => 0,
                'password' => Hash::make('password'),
                'email_verified_at' => now(),
                'created_at' => now(),
                'updated_at' => now(),
            ],
            [
                'name' => 'Rizky Ramadhan',
                'email' => 'rizky@example.com',
                'role' => 'user',
                'subscription_tier' => 'free',
                'subscription_plan' => null,
                'subscription_expires_at' => null,
                'subscription_streak_months' => 0,
                'password' => Hash::make('password'),
                'email_verified_at' => now(),
                'created_at' => now(),
                'updated_at' => now(),
            ],
        ]);
    }
}
