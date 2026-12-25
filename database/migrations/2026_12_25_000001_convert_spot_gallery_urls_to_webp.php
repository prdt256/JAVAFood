<?php

use App\Models\CulinarySpot;
use App\Support\CatalogCache;
use Illuminate\Database\Migrations\Migration;

return new class extends Migration
{
    /**
     * Update legacy .jpg/.jpeg paths in culinary_spots (gallery_urls & menu_items)
     * to .webp so servers without Apache .htaccess (such as Railway / Nginx)
     * serve the optimized WebP assets directly.
     */
    public function up(): void
    {
        $rewrite = static function (mixed $value): mixed {
            if (! is_string($value)) {
                return $value;
            }

            if (preg_match('#^(/images/(?:spots|food)/.+)\.(jpe?g)$#i', $value, $matches)) {
                return $matches[1] . '.webp';
            }

            return $value;
        };

        CulinarySpot::query()
            ->select(['id', 'gallery_urls', 'menu_items'])
            ->chunkById(100, function ($spots) use ($rewrite): void {
                foreach ($spots as $spot) {
                    $dirty = false;

                    if (is_array($spot->gallery_urls)) {
                        $updatedGallery = array_map($rewrite, $spot->gallery_urls);
                        if ($updatedGallery !== $spot->gallery_urls) {
                            $spot->gallery_urls = $updatedGallery;
                            $dirty = true;
                        }
                    }

                    if (is_array($spot->menu_items)) {
                        $updatedMenus = array_map(function ($item) use ($rewrite) {
                            if (is_array($item) && isset($item['image'])) {
                                $item['image'] = $rewrite($item['image']);
                            }

                            return $item;
                        }, $spot->menu_items);

                        if ($updatedMenus !== $spot->menu_items) {
                            $spot->menu_items = $updatedMenus;
                            $dirty = true;
                        }
                    }

                    if ($dirty) {
                        $spot->saveQuietly();
                    }
                }
            });

        CatalogCache::bump();
    }

    public function down(): void
    {
        // One-way asset optimization migration (.jpg originals were replaced by .webp).
    }
};
