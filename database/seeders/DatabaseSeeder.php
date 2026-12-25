<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        $this->call([
            UserSeeder::class,
            RealSemarangDataSeeder::class,
            SemarangExpansionSeeder::class,
            ReviewSeeder::class,
            AnalyticSeeder::class,
            TransactionSeeder::class,
        ]);
    }
}
