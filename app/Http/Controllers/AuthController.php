<?php

namespace App\Http\Controllers;

use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rules;
use Inertia\Inertia;

class AuthController extends Controller
{
    public function showLogin(Request $request)
    {
        if ($request->boolean('direct')) {
            $request->session()->forget('url.intended');
        }

        return Inertia::render('Auth/Login');
    }

    public function login(Request $request)
    {
        $credentials = $request->validate([
            'email' => ['required', 'email'],
            'password' => ['required'],
        ]);

        if (Auth::attempt($credentials, $request->boolean('remember'))) {
            $request->session()->regenerate();

            $user = Auth::user();
            $intended = (string) $request->session()->pull('url.intended', '');
            $intendedPath = parse_url($intended, PHP_URL_PATH) ?: '';

            if ($user->isAdmin()) {
                $targetUrl = str_starts_with($intendedPath, '/admin') ? $intended : '/admin/dashboard';
            } elseif ($user->isMerchant()) {
                $targetUrl = str_starts_with($intendedPath, '/merchant') ? $intended : '/merchant/dashboard';
            } else {
                $targetUrl = $intended !== '' ? $intended : '/';
            }

            if ($request->header('X-Inertia')) {
                return Inertia::location($targetUrl);
            }

            return redirect($targetUrl);
        }

        return back()->withErrors([
            'email' => 'Email atau password salah.',
        ])->onlyInput('email');
    }

    public function showRegister()
    {
        return Inertia::render('Auth/Register');
    }

    public function register(Request $request)
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'string', 'email', 'max:255', 'unique:users'],
            'password' => ['required', 'confirmed', Rules\Password::defaults()],
            'role' => ['nullable', 'string', 'in:user,merchant'],
        ]);

        $role = $validated['role'] ?? 'user';

        $user = User::create([
            'name' => $validated['name'],
            'email' => $validated['email'],
            'password' => Hash::make($validated['password']),
            'role' => $role,
        ]);

        Auth::login($user);

        if ($role === 'merchant') {
            return redirect('/merchant/dashboard');
        }

        return redirect('/');
    }

    public function logout(Request $request)
    {
        Auth::guard('web')->logout();
        $request->session()->invalidate();
        $request->session()->regenerateToken();

        if ($request->header('X-Inertia')) {
            return Inertia::location('/');
        }

        return redirect('/');
    }
}
