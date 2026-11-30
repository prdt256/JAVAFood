<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('reviews', function (Blueprint $table) {
            if (!Schema::hasColumn('reviews', 'owner_reply')) {
                $table->text('owner_reply')->nullable()->after('comment');
            }
            if (!Schema::hasColumn('reviews', 'owner_replied_at')) {
                $table->timestamp('owner_replied_at')->nullable()->after('owner_reply');
            }
        });
    }

    public function down(): void
    {
        Schema::table('reviews', function (Blueprint $table) {
            $table->dropColumn(['owner_reply', 'owner_replied_at']);
        });
    }
};

