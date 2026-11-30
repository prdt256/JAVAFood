<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('culinary_spots', function (Blueprint $table) {
            if (! Schema::hasColumn('culinary_spots', 'opening_hours')) {
                $table->string('opening_hours', 100)->nullable()->after('address');
            }
            if (! Schema::hasColumn('culinary_spots', 'contact_phone')) {
                $table->string('contact_phone', 30)->nullable()->after('opening_hours');
            }
        });
    }

    public function down(): void
    {
        Schema::table('culinary_spots', function (Blueprint $table) {
            $cols = [];
            if (Schema::hasColumn('culinary_spots', 'opening_hours')) {
                $cols[] = 'opening_hours';
            }
            if (Schema::hasColumn('culinary_spots', 'contact_phone')) {
                $cols[] = 'contact_phone';
            }
            if (! empty($cols)) {
                $table->dropColumn($cols);
            }
        });
    }
};
