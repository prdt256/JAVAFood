<?php

use App\Http\Controllers\AdminController;
use App\Http\Controllers\AuthController;
use App\Http\Controllers\CulinarySpotController;
use App\Http\Controllers\GoogleAuthController;
use App\Http\Controllers\MembershipController;
use App\Http\Controllers\MerchantDashboardController;
use App\Http\Controllers\ReviewController;
use App\Http\Controllers\TransactionController;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| Public Routes
|--------------------------------------------------------------------------
*/
Route::get('/', [CulinarySpotController::class, 'landing'])->name('home');
Route::get('/jelajah', [CulinarySpotController::class, 'index'])->name('explore');
Route::get('/about', [CulinarySpotController::class, 'about'])->name('about');
Route::get('/membership', [MembershipController::class, 'index'])->name('membership.index');
Route::get('/spot/submit', [CulinarySpotController::class, 'createSubmission'])->middleware(['auth', 'role:admin'])->name('spot.submit');
Route::get('/spot/{id}', [CulinarySpotController::class, 'show']);

// Navigation pages moved to auth group

/*
|--------------------------------------------------------------------------
| Auth Routes (Guest Only)
|--------------------------------------------------------------------------
*/
Route::middleware('guest')->group(function () {
    Route::get('/login', [AuthController::class, 'showLogin'])->name('login');
    Route::post('/login', [AuthController::class, 'login'])->middleware('throttle:login');
    Route::get('/register', [AuthController::class, 'showRegister'])->name('register');
    Route::post('/register', [AuthController::class, 'register'])->middleware('throttle:10,1');

    // Google OAuth 2.0
    Route::get('/auth/google/redirect', [GoogleAuthController::class, 'redirect'])->name('auth.google.redirect');
    Route::get('/auth/google/callback', [GoogleAuthController::class, 'callback'])->name('auth.google.callback');
});

/*
|--------------------------------------------------------------------------
| Authenticated Routes
|--------------------------------------------------------------------------
*/
Route::middleware('auth')->group(function () {
    Route::post('/logout', [AuthController::class, 'logout'])->name('logout');

    // Navigation pages (Favorites, Profile — legacy /orders redirects cleanly to /favorites)
    Route::get('/favorites', [\App\Http\Controllers\FavoriteController::class, 'index'])->name('favorites');
    Route::redirect('/orders', '/favorites')->name('orders');

    Route::get('/profile', function () {
        return \Inertia\Inertia::render('Profile');
    })->name('profile');

    // Reviews
    Route::post('/reviews', [ReviewController::class, 'store'])->name('reviews.store');
    Route::put('/reviews/{id}', [ReviewController::class, 'update'])->name('reviews.update');
    Route::post('/reviews/{id}/reply', [ReviewController::class, 'reply'])->middleware('role:merchant,admin')->name('reviews.reply');

    // Direct Spot Submission & Management (Admin Only)
    Route::post('/spot/submit', [CulinarySpotController::class, 'submit'])->middleware('role:admin')->name('spot.submit.store');
    Route::post('/spot/{id}/report-close', [CulinarySpotController::class, 'reportClose'])->middleware('role:admin')->name('spot.report-close');

    // Transactions (Promoted Culinary, Midtrans status verification & receipt resend)
    Route::post('/transactions', [TransactionController::class, 'store'])->name('transactions.store');
    Route::post('/transactions/{orderId}/resend-receipt', [TransactionController::class, 'resendReceipt'])
        ->middleware('throttle:5,1')
        ->name('transactions.resend-receipt');
    Route::post('/payments/{orderId}/verify-midtrans', [TransactionController::class, 'verifyMidtransStatus'])->name('payments.verify-midtrans');

    // Favorites (and Member-only Folder organization)
    Route::post('/favorites/{id}', [\App\Http\Controllers\FavoriteController::class, 'toggle'])->name('favorites.toggle');
    Route::put('/favorites/{id}/folder', [\App\Http\Controllers\FavoriteController::class, 'updateFolder'])->name('favorites.folder');

    // Membership (Free Tier vs Paid Tier), Buah Tangan & CS Chat
    Route::post('/membership/subscribe', [MembershipController::class, 'subscribe'])->name('membership.subscribe');
    Route::post('/membership/claim-buah-tangan', [MembershipController::class, 'claimBuahTangan'])->name('membership.claim');
    Route::post('/support/messages', [MembershipController::class, 'sendMessage'])->name('support.messages.store');
    Route::post('/notifications/read-all', [MembershipController::class, 'markNotificationsRead'])->name('notifications.read-all');

    // Profile Management
    Route::get('/profile/edit', [\App\Http\Controllers\ProfileController::class, 'edit'])->name('profile.edit');
    Route::put('/profile', [\App\Http\Controllers\ProfileController::class, 'update'])->name('profile.update');
    Route::get('/profile/security', [\App\Http\Controllers\ProfileController::class, 'security'])->name('profile.security');
    Route::put('/profile/password', [\App\Http\Controllers\ProfileController::class, 'updatePassword'])->name('profile.password');
    Route::get('/profile/notifications', [\App\Http\Controllers\ProfileController::class, 'notifications'])->name('profile.notifications');
    Route::get('/profile/help', [\App\Http\Controllers\ProfileController::class, 'help'])->name('profile.help');
});

/*
|--------------------------------------------------------------------------
| Merchant Routes
|--------------------------------------------------------------------------
*/
Route::middleware(['auth', 'role:merchant,admin'])->prefix('merchant')->group(function () {
    // Dashboard
    Route::get('/dashboard', [MerchantDashboardController::class, 'index'])->name('merchant.dashboard');

    // My Shops
    Route::get('/shops', [MerchantDashboardController::class, 'shops'])->name('merchant.shops');

    // Register New Shop
    Route::get('/shop/create', [MerchantDashboardController::class, 'createShop'])->name('merchant.shop.create');
    Route::post('/shop', [MerchantDashboardController::class, 'storeShop'])->name('merchant.shop.store');

    // Edit Shop
    Route::get('/shop/{id}/edit', [MerchantDashboardController::class, 'editShop'])->name('merchant.shop.edit');
    Route::put('/shop/{id}', [MerchantDashboardController::class, 'updateShop'])->name('merchant.shop.update');

    // Promotion
    Route::get('/promotion', [MerchantDashboardController::class, 'promotion'])->name('merchant.promotion');

    // Membership (inside Merchant panel)
    Route::get('/membership', [MerchantDashboardController::class, 'membership'])->name('merchant.membership');
    Route::post('/membership/apply-seo', [MerchantDashboardController::class, 'applySeo'])->name('merchant.membership.apply-seo');

    // Payments History
    Route::get('/payments', [MerchantDashboardController::class, 'payments'])->name('merchant.payments');

    // Activity Logs
    Route::get('/logs', [MerchantDashboardController::class, 'logs'])->name('merchant.logs');
});

/*
|--------------------------------------------------------------------------
| Admin Routes
|--------------------------------------------------------------------------
*/
Route::middleware(['auth', 'role:admin'])->prefix('admin')->group(function () {
    // Admin Dashboard & Moderation
    Route::get('/dashboard', [AdminController::class, 'dashboard'])->name('admin.dashboard');
    Route::post('/spots/{id}/approve', [AdminController::class, 'approveSpot'])->name('admin.spots.approve');
    Route::post('/spots/{id}/reject', [AdminController::class, 'rejectSpot'])->name('admin.spots.reject');
    Route::post('/spots/{id}/close', [AdminController::class, 'markClosed'])->name('admin.spots.close');
    Route::post('/spots/{id}/toggle-promote', [AdminController::class, 'togglePromote'])->name('admin.spots.toggle-promote');
    Route::put('/spots/{id}/assign-owner', [AdminController::class, 'assignOwner'])->name('admin.spots.assign-owner');
    Route::put('/users/{id}/role', [AdminController::class, 'updateUserRole'])->name('admin.users.role');
    Route::post('/transactions/{id}/approve', [AdminController::class, 'approveTransaction'])->name('admin.transactions.approve');
    Route::post('/transactions/{id}/reject', [AdminController::class, 'rejectTransaction'])->name('admin.transactions.reject');
    Route::post('/support/{userId}/reply', [AdminController::class, 'replySupport'])->name('admin.support.reply');
    Route::delete('/reviews/{id}', [AdminController::class, 'deleteReview'])->name('admin.reviews.delete');

    // Legacy admin CRUD
    Route::post('/spots', [CulinarySpotController::class, 'store'])->name('admin.spots.store');
    Route::put('/spots/{id}', [CulinarySpotController::class, 'update'])->name('admin.spots.update');
    Route::post('/spots/{id}/photos', [CulinarySpotController::class, 'addPhotos'])->name('admin.spots.photos.add');
    Route::delete('/spots/{id}/photos/{mediaId}', [CulinarySpotController::class, 'deletePhoto'])->name('admin.spots.photos.delete');

    // Admin Categories & Tags CRUD
    Route::post('/categories', [\App\Http\Controllers\AdminCategoryController::class, 'store'])->name('admin.categories.store');
    Route::put('/categories/{id}', [\App\Http\Controllers\AdminCategoryController::class, 'update'])->name('admin.categories.update');
    Route::delete('/categories/{id}', [\App\Http\Controllers\AdminCategoryController::class, 'destroy'])->name('admin.categories.destroy');

    Route::post('/tags', [\App\Http\Controllers\AdminTagController::class, 'store'])->name('admin.tags.store');
    Route::delete('/tags/{id}', [\App\Http\Controllers\AdminTagController::class, 'destroy'])->name('admin.tags.destroy');
});

/*
|--------------------------------------------------------------------------
| Local-Only Email Receipt Preview Route
|--------------------------------------------------------------------------
*/
if (app()->isLocal()) {
    Route::get('/dev/preview-receipt', function (\Illuminate\Http\Request $request) {
        $isPromotion = $request->query('type') === 'promotion';
        $user = new \App\Models\User([
            'name' => 'Budi Santoso',
            'email' => 'budi@javafood.my.id',
            'role' => $isPromotion ? 'merchant' : 'user',
        ]);

        $tx = new \App\Models\Transaction([
            'order_id' => $isPromotion ? 'JF-PRM-8K2M9X1Q' : 'JF-MBR-BGCZKICT',
            'type' => $isPromotion ? 'spot_promotion' : 'membership',
            'package_key' => $isPromotion ? 'premium' : 'food_monthly',
            'package_name' => $isPromotion ? 'Promosi Gold (15 Hari)' : 'Paket Pencicip (1 Bulan)',
            'status' => 'paid',
            'amount' => $isPromotion ? 150000 : 12000,
            'payment_method' => 'Midtrans (QRIS)',
            'paid_at' => now(),
        ]);
        $tx->setRelation('user', $user);

        if ($isPromotion) {
            $tx->setRelation('culinarySpot', new \App\Models\CulinarySpot([
                'name' => 'Lumpia Gang Lombok Semarang',
            ]));
        }

        return (new \App\Mail\TransactionReceiptMail(
            $tx,
            null,
            $isPromotion ? null : now()->addMonth(),
            $request->boolean('resend')
        ))->render();
    });
}
