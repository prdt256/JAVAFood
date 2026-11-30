<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasTable('users')) {
            return;
        }

        $emailUpdates = [
            'admin@semarangfood.com' => 'admin@javafood.com',
            'merchant1@semarangfood.com' => 'merchant1@javafood.com',
            'merchant2@semarangfood.com' => 'merchant2@javafood.com',
            'admin_legendaris@semarangfood.com' => 'admin_legendaris@javafood.com',
        ];

        foreach ($emailUpdates as $oldEmail => $newEmail) {
            $alreadyExists = DB::table('users')->where('email', $newEmail)->exists();
            if (! $alreadyExists) {
                DB::table('users')
                    ->where('email', $oldEmail)
                    ->update(['email' => $newEmail, 'updated_at' => now()]);
            }
        }

        DB::table('users')
            ->where('name', 'Admin Semarang Food')
            ->update(['name' => 'Admin JAVAFood', 'updated_at' => now()]);
    }

    public function down(): void
    {
        if (! Schema::hasTable('users')) {
            return;
        }

        $emailReverts = [
            'admin@javafood.com' => 'admin@semarangfood.com',
            'merchant1@javafood.com' => 'merchant1@semarangfood.com',
            'merchant2@javafood.com' => 'merchant2@semarangfood.com',
            'admin_legendaris@javafood.com' => 'admin_legendaris@semarangfood.com',
        ];

        foreach ($emailReverts as $newEmail => $oldEmail) {
            $alreadyExists = DB::table('users')->where('email', $oldEmail)->exists();
            if (! $alreadyExists) {
                DB::table('users')
                    ->where('email', $newEmail)
                    ->update(['email' => $oldEmail, 'updated_at' => now()]);
            }
        }

        DB::table('users')
            ->where('name', 'Admin JAVAFood')
            ->update(['name' => 'Admin Semarang Food', 'updated_at' => now()]);
    }
};
