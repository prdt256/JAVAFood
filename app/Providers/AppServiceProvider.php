<?php

namespace App\Providers;

use App\Models\Category;
use App\Models\CulinarySpot;
use App\Models\Review;
use App\Models\Tag;
use App\Support\CatalogCache;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Facades\URL;
use Illuminate\Support\ServiceProvider;
use Spatie\MediaLibrary\MediaCollections\Models\Media;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        //
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        if (str_starts_with((string) config('app.url'), 'https://')) {
            URL::forceScheme('https');
        }

        RateLimiter::for('api', function (Request $request) {
            return Limit::perMinute(60)->by($request->user()?->id ?: $request->ip());
        });

        RateLimiter::for('login', function (Request $request) {
            return Limit::perMinute(5)->by($request->email ?: $request->ip());
        });

        // Automatically flush catalog cache whenever content or ratings change
        $invalidateCatalog = static fn () => CatalogCache::bump();

        foreach ([CulinarySpot::class, Category::class, Tag::class, Review::class, Media::class] as $modelClass) {
            $modelClass::saved($invalidateCatalog);
            $modelClass::deleted($invalidateCatalog);
        }
    }
}
