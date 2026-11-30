<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->string('subscription_tier')->default('free')->after('role');
            $table->string('subscription_plan')->nullable()->after('subscription_tier');
            $table->timestamp('subscription_expires_at')->nullable()->after('subscription_plan');
            $table->integer('subscription_streak_months')->default(0)->after('subscription_expires_at');
            $table->json('buah_tangan_claims')->nullable()->after('subscription_streak_months');
        });

        Schema::create('support_messages', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->nullable()->constrained()->cascadeOnDelete();
            $table->string('sender_type')->default('user'); // 'user' or 'cs'
            $table->string('topic')->nullable();
            $table->text('message');
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('support_messages');

        Schema::table('users', function (Blueprint $table) {
            $table->dropColumn([
                'subscription_tier',
                'subscription_plan',
                'subscription_expires_at',
                'subscription_streak_months',
                'buah_tangan_claims',
            ]);
        });
    }
};

