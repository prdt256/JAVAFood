<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('culinary_spots', function (Blueprint $table) {
            $table->index(['status', 'is_promoted'], 'idx_spots_status_promoted');
            $table->index(['latitude', 'longitude'], 'idx_spots_lat_lng');
        });

        Schema::table('reviews', function (Blueprint $table) {
            $table->index(['spot_id', 'rating'], 'idx_reviews_spot_rating');
        });

        Schema::table('favorites', function (Blueprint $table) {
            $table->index(['user_id', 'culinary_spot_id'], 'idx_favorites_user_spot');
        });

        Schema::table('support_messages', function (Blueprint $table) {
            $table->index(['user_id', 'sender_type', 'created_at'], 'idx_support_user_sender_date');
        });

        Schema::table('notifications', function (Blueprint $table) {
            $table->index(['notifiable_type', 'notifiable_id', 'read_at'], 'idx_notifications_unread');
        });
    }

    public function down(): void
    {
        Schema::table('culinary_spots', function (Blueprint $table) {
            $table->dropIndex('idx_spots_status_promoted');
            $table->dropIndex('idx_spots_lat_lng');
        });

        Schema::table('reviews', function (Blueprint $table) {
            $table->dropIndex('idx_reviews_spot_rating');
        });

        Schema::table('favorites', function (Blueprint $table) {
            $table->dropIndex('idx_favorites_user_spot');
        });

        Schema::table('support_messages', function (Blueprint $table) {
            $table->dropIndex('idx_support_user_sender_date');
        });

        Schema::table('notifications', function (Blueprint $table) {
            $table->dropIndex('idx_notifications_unread');
        });
    }
};

