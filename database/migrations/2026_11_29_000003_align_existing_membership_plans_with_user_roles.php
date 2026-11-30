<?php

use App\Support\MembershipPlanCatalog;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        $users = DB::table('users')
            ->whereNotNull('subscription_plan')
            ->get(['id', 'role', 'subscription_plan']);

        foreach ($users as $user) {
            $role = $user->role ?? 'user';
            $normalized = MembershipPlanCatalog::normalizePlanForRole($user->subscription_plan, $role);

            if ($normalized && $normalized !== $user->subscription_plan) {
                DB::table('users')
                    ->where('id', $user->id)
                    ->update(['subscription_plan' => $normalized]);
            }
        }
    }

    public function down(): void
    {
        // Non-destructive data alignment migration.
    }
};
