<?php

namespace App\Support;

use Closure;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Str;

class CatalogCache
{
    private const VERSION_KEY = 'javafood:catalog_version';

    /**
     * Get the current catalog cache version token.
     * Works across all Laravel cache drivers (database, file, array, redis)
     * without requiring cache tags.
     */
    public static function version(): string
    {
        return (string) Cache::rememberForever(self::VERSION_KEY, fn () => Str::random(12));
    }

    /**
     * Remember a catalog value scoped to the active catalog version.
     */
    public static function remember(string $key, int $ttlSeconds, Closure $callback): mixed
    {
        $scopedKey = 'javafood:catalog:' . self::version() . ':' . $key;

        return Cache::remember($scopedKey, $ttlSeconds, $callback);
    }

    /**
     * Instantly invalidate all cached catalog payloads when spots, categories,
     * tags, media, or reviews are created, updated, or deleted.
     */
    public static function bump(): void
    {
        Cache::forever(self::VERSION_KEY, Str::random(12));
    }
}

