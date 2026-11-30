<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('transactions', function (Blueprint $table) {
            $table->unsignedBigInteger('spot_id')->nullable()->change();
            $table->string('type', 32)->default('spot_promotion')->after('spot_id');
            $table->string('package_key', 50)->nullable()->after('type');
            $table->string('package_name', 120)->nullable()->after('package_key');
            $table->unsignedSmallInteger('duration_months')->nullable()->after('package_name');
            $table->boolean('is_extension')->default(false)->after('duration_months');
            $table->string('payment_method', 60)->nullable()->after('amount');
            $table->string('sender_note', 180)->nullable()->after('payment_method');
            $table->foreignId('approved_by')->nullable()->after('paid_at')->constrained('users')->nullOnDelete();
            $table->string('admin_note', 255)->nullable()->after('approved_by');
            $table->timestamp('rejected_at')->nullable()->after('admin_note');
        });
    }

    public function down(): void
    {
        Schema::table('transactions', function (Blueprint $table) {
            $table->dropConstrainedForeignId('approved_by');
            $table->dropColumn([
                'type',
                'package_key',
                'package_name',
                'duration_months',
                'is_extension',
                'payment_method',
                'sender_note',
                'admin_note',
                'rejected_at',
            ]);
        });
    }
};
