<?php

namespace App\Support;

/**
 * Single source of truth for JAVAFood membership plan keys, pricing, durations,
 * and strict role-based separation (`user` vs `merchant` vs `admin` super-access).
 */
class MembershipPlanCatalog
{
    public const USER_PLANS = [
        'food_monthly',
        'food_quarterly',
        'food_yearly',
    ];

    public const MERCHANT_PLANS = [
        'ningrat_monthly',
        'juragan_quarterly',
        'sultan_yearly',
    ];

    private const USER_TO_MERCHANT_MAP = [
        'food_monthly' => 'ningrat_monthly',
        'food_quarterly' => 'juragan_quarterly',
        'food_yearly' => 'sultan_yearly',
    ];

    private const MERCHANT_TO_USER_MAP = [
        'ningrat_monthly' => 'food_monthly',
        'juragan_quarterly' => 'food_quarterly',
        'sultan_yearly' => 'food_yearly',
    ];

    private const META = [
        'food_monthly' => [
            'name' => 'Paket Pencicip (1 Bulan)',
            'months' => 1,
            'amount' => 12000,
            'price' => 'Rp 12.000',
            'audience' => 'user',
        ],
        'food_quarterly' => [
            'name' => 'Paket Pelancong (3 Bulan)',
            'months' => 3,
            'amount' => 29000,
            'price' => 'Rp 29.000',
            'audience' => 'user',
        ],
        'food_yearly' => [
            'name' => 'Paket Penjelajah Sejati (12 Bulan)',
            'months' => 12,
            'amount' => 89000,
            'price' => 'Rp 89.000',
            'audience' => 'user',
        ],
        'ningrat_monthly' => [
            'name' => 'Paket Ningrat (1 Bulan)',
            'months' => 1,
            'amount' => 29000,
            'price' => 'Rp 29.000',
            'audience' => 'merchant',
        ],
        'juragan_quarterly' => [
            'name' => 'Paket Juragan (3 Bulan)',
            'months' => 3,
            'amount' => 69000,
            'price' => 'Rp 69.000',
            'audience' => 'merchant',
        ],
        'sultan_yearly' => [
            'name' => 'Paket Sultan (12 Bulan)',
            'months' => 12,
            'amount' => 199000,
            'price' => 'Rp 199.000',
            'audience' => 'merchant',
        ],
    ];

    /**
     * All valid plan keys accepted across endpoints (excluding 'free').
     */
    public static function allPaidKeys(): array
    {
        return array_keys(self::META);
    }

    /**
     * Allowed plan choices (`free` + paid tiers) for a specific user role.
     */
    public static function allowedPlansForRole(string $role): array
    {
        if ($role === 'admin') {
            return ['free', ...self::USER_PLANS, ...self::MERCHANT_PLANS];
        }

        if ($role === 'merchant') {
            return ['free', ...self::MERCHANT_PLANS];
        }

        return ['free', ...self::USER_PLANS];
    }

    /**
     * Check whether the given account role is allowed to subscribe to the requested plan.
     */
    public static function canSubscribe(string $role, string $plan): bool
    {
        return in_array($plan, self::allowedPlansForRole($role), true);
    }

    /**
     * Map any legacy or cross-role plan key to its equivalent plan for the given role.
     */
    public static function normalizePlanForRole(?string $plan, string $role): ?string
    {
        if (! $plan || ! isset(self::META[$plan])) {
            return null;
        }

        if ($role === 'admin') {
            return $plan;
        }

        if ($role === 'merchant') {
            return self::USER_TO_MERCHANT_MAP[$plan] ?? $plan;
        }

        return self::MERCHANT_TO_USER_MAP[$plan] ?? $plan;
    }

    /**
     * Metadata for a paid membership plan.
     */
    public static function meta(string $plan): array
    {
        return self::META[$plan] ?? self::META['food_monthly'];
    }
}
