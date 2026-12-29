<?php

namespace App\Http\Controllers;

use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;
use Laravel\Socialite\Facades\Socialite;

class GoogleAuthController extends Controller
{
    public static function isConfigured(): bool
    {
        return filled(config('services.google.client_id'))
            && filled(config('services.google.client_secret'));
    }

    public function redirect(Request $request)
    {
        if (! self::isConfigured()) {
            return redirect()->route('login')->with(
                'error',
                'Login dengan Google belum dikonfigurasi di server. Silakan masuk menggunakan email dan kata sandi.'
            );
        }

        $requestedRole = (string) $request->query('role', '');
        if (in_array($requestedRole, ['user', 'merchant'], true)) {
            $request->session()->put('google_oauth_role', $requestedRole);
        } else {
            $request->session()->forget('google_oauth_role');
        }

        return Socialite::driver('google')->redirect();
    }

    public function callback(Request $request)
    {
        if (! self::isConfigured()) {
            return redirect()->route('login')->with(
                'error',
                'Login dengan Google belum dikonfigurasi di server.'
            );
        }

        if ($request->filled('error')) {
            return redirect()->route('login')->with(
                'error',
                'Proses masuk dengan Google dibatalkan.'
            );
        }

        try {
            $googleUser = Socialite::driver('google')->user();
        } catch (\Throwable $e) {
            Log::warning('Google OAuth callback gagal: ' . $e->getMessage());

            return redirect()->route('login')->with(
                'error',
                'Gagal memverifikasi akun Google. Silakan coba masuk lagi.'
            );
        }

        $googleId = trim((string) $googleUser->getId());
        $email = strtolower(trim((string) $googleUser->getEmail()));

        if ($googleId === '' || $email === '') {
            return redirect()->route('login')->with(
                'error',
                'Akun Google tidak menyertakan alamat email yang valid.'
            );
        }

        $preferredRole = (string) $request->session()->pull('google_oauth_role', 'user');
        $safeRole = in_array($preferredRole, ['user', 'merchant'], true) ? $preferredRole : 'user';

        $avatarUrl = $googleUser->getAvatar();
        if (is_string($avatarUrl) && strlen($avatarUrl) > 255) {
            $avatarUrl = null;
        }

        $user = User::where('google_id', $googleId)->first()
            ?? User::whereRaw('LOWER(email) = ?', [$email])->first();

        if ($user) {
            $updates = [];

            if (! $user->google_id) {
                $updates['google_id'] = $googleId;
            }
            if (! $user->email_verified_at) {
                $updates['email_verified_at'] = now();
            }
            if (! $user->avatar && $avatarUrl) {
                $updates['avatar'] = $avatarUrl;
            }

            if ($updates !== []) {
                $user->update($updates);
            }
        } else {
            $displayName = trim((string) ($googleUser->getName() ?: $googleUser->getNickname() ?: Str::before($email, '@')));

            $user = User::create([
                'name' => Str::limit($displayName, 255, ''),
                'email' => $email,
                'google_id' => $googleId,
                'avatar' => $avatarUrl,
                'email_verified_at' => now(),
                'password' => null,
                'role' => $safeRole,
            ]);
        }

        Auth::login($user, true);
        $request->session()->regenerate();

        $intended = (string) $request->session()->pull('url.intended', '');
        $intendedPath = parse_url($intended, PHP_URL_PATH) ?: '';

        if ($user->isAdmin()) {
            $targetUrl = str_starts_with($intendedPath, '/admin') ? $intended : '/admin/dashboard';
        } elseif ($user->isMerchant()) {
            $targetUrl = str_starts_with($intendedPath, '/merchant') ? $intended : '/merchant/dashboard';
        } else {
            $targetUrl = $intended !== '' ? $intended : '/';
        }

        return redirect($targetUrl);
    }
}
