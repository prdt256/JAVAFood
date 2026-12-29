<?php

namespace App\Models;

// use Illuminate\Contracts\Auth\MustVerifyEmail;
use Database\Factories\UserFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Hidden;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;

#[Fillable([
    'name',
    'email',
    'google_id',
    'password',
    'role',
    'avatar',
    'email_verified_at',
    'subscription_tier',
    'subscription_plan',
    'subscription_expires_at',
    'subscription_streak_months',
    'buah_tangan_claims',
])]
#[Hidden(['password', 'remember_token'])]
class User extends Authenticatable
{
    /** @use HasFactory<UserFactory> */
    use HasFactory, Notifiable, HasApiTokens;

    protected $appends = ['avatar_url', 'has_password', 'is_google_connected'];

    public function getAvatarUrlAttribute(): ?string
    {
        $avatar = $this->attributes['avatar'] ?? null;
        if (! $avatar) {
            return null;
        }

        if (str_starts_with($avatar, 'http://') || str_starts_with($avatar, 'https://')) {
            return $avatar;
        }

        return '/storage/' . ltrim($avatar, '/');
    }

    public function getHasPasswordAttribute(): bool
    {
        return array_key_exists('password', $this->attributes) && filled($this->attributes['password']);
    }

    public function getIsGoogleConnectedAttribute(): bool
    {
        return array_key_exists('google_id', $this->attributes) && filled($this->attributes['google_id']);
    }

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
            'subscription_expires_at' => 'datetime',
            'subscription_streak_months' => 'integer',
            'buah_tangan_claims' => 'array',
        ];
    }

    public function supportMessages()
    {
        return $this->hasMany(SupportMessage::class);
    }

    public function reviews()
    {
        return $this->hasMany(Review::class);
    }

    public function transactions()
    {
        return $this->hasMany(Transaction::class);
    }

    public function favorites()
    {
        return $this->hasMany(Favorite::class);
    }

    public function shops()
    {
        return $this->hasMany(CulinarySpot::class, 'owner_id');
    }

    public function isAdmin(): bool
    {
        return $this->role === 'admin';
    }

    public function isMerchant(): bool
    {
        return $this->role === 'merchant';
    }
}
