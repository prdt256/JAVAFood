<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Laravel\Scout\Searchable;
use Spatie\MediaLibrary\HasMedia;
use Spatie\MediaLibrary\InteractsWithMedia;
use Spatie\MediaLibrary\MediaCollections\Models\Media;

class CulinarySpot extends Model implements HasMedia
{
    use Searchable, InteractsWithMedia;

    protected $guarded = [];

    protected $appends = ['average_rating', 'review_count', 'image_url'];

    protected function casts(): array
    {
        return [
            'is_promoted' => 'boolean',
            'latitude' => 'float',
            'longitude' => 'float',
            'price' => 'float',
            'menu_items' => 'array',
            'social_links' => 'array',
            'gallery_urls' => 'array',
        ];
    }

    public function category()
    {
        return $this->belongsTo(Category::class);
    }

    public function tags()
    {
        return $this->belongsToMany(Tag::class);
    }

    public function reviews()
    {
        return $this->hasMany(Review::class, 'spot_id');
    }

    public function transactions()
    {
        return $this->hasMany(Transaction::class, 'spot_id');
    }

    public function analytics()
    {
        return $this->hasMany(Analytic::class, 'spot_id');
    }

    public function favoritedBy()
    {
        return $this->hasMany(Favorite::class, 'culinary_spot_id');
    }

    public function owner()
    {
        return $this->belongsTo(User::class, 'owner_id');
    }

    public function submittedBy()
    {
        return $this->belongsTo(User::class, 'submitted_by');
    }

    /**
     * Scope: only approved spots.
     */
    public function scopeApproved($query)
    {
        return $query->where('status', 'approved');
    }

    /**
     * Scope: exclude closed spots.
     */
    public function scopeActive($query)
    {
        return $query->where('status', '!=', 'closed');
    }

    /**
     * Scope: eager-load review aggregates in a single SQL query (prevents N+1).
     */
    public function scopeWithRatingStats($query)
    {
        return $query->withAvg('reviews', 'rating')->withCount('reviews');
    }

    /**
     * Computed average rating from reviews (uses eager-loaded value when available).
     */
    public function getAverageRatingAttribute(): float
    {
        if (array_key_exists('reviews_avg_rating', $this->attributes)) {
            return round((float) ($this->attributes['reviews_avg_rating'] ?? 0), 1);
        }

        if ($this->relationLoaded('reviews')) {
            return round((float) ($this->reviews->avg('rating') ?? 0), 1);
        }

        return round((float) ($this->reviews()->avg('rating') ?? 0), 1);
    }

    /**
     * Computed review count (uses eager-loaded value when available).
     */
    public function getReviewCountAttribute(): int
    {
        if (array_key_exists('reviews_count', $this->attributes)) {
            return (int) ($this->attributes['reviews_count'] ?? 0);
        }

        if ($this->relationLoaded('reviews')) {
            return $this->reviews->count();
        }

        return $this->reviews()->count();
    }

    /**
     * Computed primary image URL (uploaded Spatie media first, then seeded gallery_urls).
     */
    public function getImageUrlAttribute(): ?string
    {
        $firstMedia = $this->relationLoaded('media')
            ? $this->media->first()
            : $this->getFirstMedia('photos');

        if ($firstMedia) {
            return $firstMedia->getUrl();
        }

        if (is_array($this->gallery_urls) && ! empty($this->gallery_urls[0])) {
            return (string) $this->gallery_urls[0];
        }

        return null;
    }

    /**
     * Searchable array for Meilisearch.
     */
    public function toSearchableArray()
    {
        return [
            'id' => $this->id,
            'name' => $this->name,
            'description' => $this->description,
            'price' => (float) $this->price,
        ];
    }

    /**
     * Spatie Media Library: auto-convert to WebP + generate thumbnails.
     */
    public function registerMediaConversions(?Media $media = null): void
    {
        $this->addMediaConversion('thumb')
            ->width(300)
            ->height(300)
            ->sharpen(10)
            ->format('webp');

        $this->addMediaConversion('medium')
            ->width(800)
            ->height(600)
            ->format('webp');
    }

    public function registerMediaCollections(): void
    {
        $this->addMediaCollection('photos');
    }
}
