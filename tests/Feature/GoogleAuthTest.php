<?php

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Facades\Hash;
use Laravel\Socialite\Contracts\Provider;
use Laravel\Socialite\Facades\Socialite;
use Laravel\Socialite\Two\User as SocialiteUser;

uses(RefreshDatabase::class);

function mockGoogleConfig(): void
{
    config([
        'services.google.client_id' => 'test-google-client-id.apps.googleusercontent.com',
        'services.google.client_secret' => 'test-google-client-secret',
        'services.google.redirect' => 'http://localhost/auth/google/callback',
    ]);
}

function makeSocialiteUser(string $id, string $email, string $name, ?string $avatar = null): SocialiteUser
{
    return (new SocialiteUser)->map([
        'id' => $id,
        'nickname' => null,
        'name' => $name,
        'email' => $email,
        'avatar' => $avatar,
    ]);
}

test('google redirect returns friendly error when credentials are not configured', function () {
    config([
        'services.google.client_id' => null,
        'services.google.client_secret' => null,
    ]);

    $this->get('/auth/google/redirect')
        ->assertRedirect('/login')
        ->assertSessionHas('error');
});

test('google redirect stores allowed registration role and ignores admin role', function () {
    mockGoogleConfig();

    $provider = Mockery::mock(Provider::class);
    $provider->shouldReceive('redirect')
        ->twice()
        ->andReturn(new RedirectResponse('https://accounts.google.com/o/oauth2/auth'));
    Socialite::shouldReceive('driver')->with('google')->twice()->andReturn($provider);

    $this->get('/auth/google/redirect?role=merchant')
        ->assertRedirect('https://accounts.google.com/o/oauth2/auth')
        ->assertSessionHas('google_oauth_role', 'merchant');

    $this->get('/auth/google/redirect?role=admin')
        ->assertRedirect('https://accounts.google.com/o/oauth2/auth')
        ->assertSessionMissing('google_oauth_role');
});

test('google callback creates new merchant user with external avatar and null password', function () {
    mockGoogleConfig();

    $avatarUrl = 'https://lh3.googleusercontent.com/a/example-photo=s96-c';
    $provider = Mockery::mock(Provider::class);
    $provider->shouldReceive('user')
        ->once()
        ->andReturn(makeSocialiteUser('google-sub-12345', 'Warung.Baru@Gmail.com', 'Pemilik Warung', $avatarUrl));
    Socialite::shouldReceive('driver')->with('google')->once()->andReturn($provider);

    $response = $this->withSession(['google_oauth_role' => 'merchant'])
        ->get('/auth/google/callback');

    $response->assertRedirect('/merchant/dashboard');

    $user = User::where('email', 'warung.baru@gmail.com')->first();
    expect($user)->not->toBeNull()
        ->and($user->google_id)->toBe('google-sub-12345')
        ->and($user->role)->toBe('merchant')
        ->and($user->email_verified_at)->not->toBeNull()
        ->and($user->has_password)->toBeFalse()
        ->and($user->is_google_connected)->toBeTrue()
        ->and($user->avatar_url)->toBe($avatarUrl);

    $this->assertAuthenticatedAs($user);
});

test('google callback links existing account by email without overwriting admin role', function () {
    mockGoogleConfig();

    $existingAdmin = User::factory()->create([
        'name' => 'Admin Lama',
        'email' => 'admin.javafood@gmail.com',
        'role' => 'admin',
        'google_id' => null,
        'email_verified_at' => null,
    ]);

    $provider = Mockery::mock(Provider::class);
    $provider->shouldReceive('user')
        ->once()
        ->andReturn(makeSocialiteUser('google-admin-999', 'ADMIN.JAVAFOOD@gmail.com', 'Admin Google', 'https://lh3.googleusercontent.com/a/admin'));
    Socialite::shouldReceive('driver')->with('google')->once()->andReturn($provider);

    $this->withSession(['google_oauth_role' => 'user'])
        ->get('/auth/google/callback')
        ->assertRedirect('/admin/dashboard');

    expect(User::where('email', 'admin.javafood@gmail.com')->count())->toBe(1);

    $fresh = $existingAdmin->fresh();
    expect($fresh->google_id)->toBe('google-admin-999')
        ->and($fresh->role)->toBe('admin')
        ->and($fresh->email_verified_at)->not->toBeNull();

    $this->assertAuthenticatedAs($fresh);
});

test('google callback handles cancellation and provider exceptions gracefully', function () {
    mockGoogleConfig();

    $this->get('/auth/google/callback?error=access_denied')
        ->assertRedirect('/login')
        ->assertSessionHas('error');

    $provider = Mockery::mock(Provider::class);
    $provider->shouldReceive('user')->once()->andThrow(new RuntimeException('Invalid state'));
    Socialite::shouldReceive('driver')->with('google')->once()->andReturn($provider);

    $this->get('/auth/google/callback')
        ->assertRedirect('/login')
        ->assertSessionHas('error');
});

test('google-only user can create a local password without current password and cannot login with blank password before setting one', function () {
    $googleUser = User::create([
        'name' => 'Pengguna Google',
        'email' => 'google.only@gmail.com',
        'google_id' => 'google-only-001',
        'password' => null,
        'role' => 'user',
        'email_verified_at' => now(),
    ]);

    // Attempting password login while password is null fails cleanly
    $this->post('/login', [
        'email' => 'google.only@gmail.com',
        'password' => 'anything123',
    ])->assertSessionHasErrors('email');

    // Can set a local password for the first time without current_password
    $this->actingAs($googleUser)
        ->put('/profile/password', [
            'password' => 'SandiBaru123!',
            'password_confirmation' => 'SandiBaru123!',
        ])
        ->assertRedirect()
        ->assertSessionHas('success');

    $fresh = $googleUser->fresh();
    expect($fresh->has_password)->toBeTrue()
        ->and(Hash::check('SandiBaru123!', $fresh->getRawOriginal('password')))->toBeTrue();

    // Once password exists, updating again requires valid current_password
    $this->actingAs($fresh)
        ->put('/profile/password', [
            'password' => 'SandiLain456!',
            'password_confirmation' => 'SandiLain456!',
        ])
        ->assertSessionHasErrors('current_password');
});
