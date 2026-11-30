<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('culinary_spots', function (Blueprint $table) {
            $table->json('menu_items')->nullable()->after('price');
            $table->json('social_links')->nullable()->after('menu_items');
            $table->json('gallery_urls')->nullable()->after('social_links');
        });
    }

    public function down(): void
    {
        Schema::table('culinary_spots', function (Blueprint $table) {
            $table->dropColumn(['menu_items', 'social_links', 'gallery_urls']);
        });
    }
};

