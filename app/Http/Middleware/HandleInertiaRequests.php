<?php

namespace App\Http\Middleware;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Middleware;

class HandleInertiaRequests extends Middleware
{
    /**
     * The root template that is loaded on the first page visit.
     *
     * @var string
     */
    protected $rootView = 'app';

    /**
     * Determine the current asset version.
     */
    public function version(Request $request): ?string
    {
        return parent::version($request);
    }

    /**
     * Define the props that are shared by default.
     *
     * @return array<string, mixed>
     */
    public function share(Request $request): array
    {
        $user = $request->user();
        $notifications = [];
        $unreadCount = 0;
        $supportMessages = [];
        $dailyChatUsed = 0;
        $pendingMembership = null;

        if ($user) {
            $pendingTx = \App\Models\Transaction::where('user_id', $user->id)
                ->where('type', 'membership')
                ->where('status', 'pending')
                ->latest('id')
                ->first(['id', 'order_id', 'package_key', 'package_name', 'amount', 'payment_method', 'created_at']);

            if ($pendingTx) {
                $pendingMembership = [
                    'id' => $pendingTx->id,
                    'order_id' => $pendingTx->order_id,
                    'package_key' => $pendingTx->package_key,
                    'package_name' => $pendingTx->package_name,
                    'amount' => (float) $pendingTx->amount,
                    'payment_method' => $pendingTx->payment_method,
                    'created_at' => $pendingTx->created_at?->format('d M Y, H:i'),
                ];
            }
            $rawNotifications = DB::table('notifications')
                ->select(['id', 'data', 'read_at', 'created_at'])
                ->where('notifiable_type', 'App\\Models\\User')
                ->where('notifiable_id', $user->id)
                ->orderByDesc('created_at')
                ->limit(25)
                ->get();

            $notifications = $rawNotifications->map(function ($n) {
                return [
                    'id' => $n->id,
                    'data' => json_decode($n->data, true) ?? [],
                    'read_at' => $n->read_at,
                    'created_at' => \Carbon\Carbon::parse($n->created_at)->format('d M Y, H:i'),
                ];
            })->values()->all();

            // Reuse in-memory notification list when under the 25-row cap to save an extra SQL COUNT(*)
            $unreadCount = $rawNotifications->count() < 25
                ? $rawNotifications->whereNull('read_at')->count()
                : DB::table('notifications')
                    ->where('notifiable_type', 'App\\Models\\User')
                    ->where('notifiable_id', $user->id)
                    ->whereNull('read_at')
                    ->count();

            // Only load 50-row CS chat history on routes that actually render CS chat
            $needsSupportChat = $request->is('profile*', 'membership*', 'merchant/membership*', 'admin*');
            if ($needsSupportChat) {
                $latestMessages = $user->supportMessages()
                    ->orderByDesc('created_at')
                    ->limit(50)
                    ->get(['id', 'sender_type', 'topic', 'message', 'created_at']);

                $todayStart = today();
                $dailyChatUsed = $latestMessages->count() < 50
                    ? $latestMessages->filter(fn ($m) => $m->sender_type === 'user' && $m->created_at >= $todayStart)->count()
                    : $user->supportMessages()->where('sender_type', 'user')->whereDate('created_at', $todayStart)->count();

                $supportMessages = $latestMessages->reverse()->values();
            }
        }

        return [
            ...parent::share($request),
            'auth' => [
                'user' => $user,
                'favorite_spots' => $user ? $user->favorites()->pluck('culinary_spot_id') : [],
                'support_messages' => $supportMessages,
                'daily_chat_used' => $dailyChatUsed,
                'notifications' => $notifications,
                'unread_notifications_count' => $unreadCount,
                'pending_membership' => $pendingMembership,
            ],
            'flash' => [
                'success' => $request->session()->get('success'),
                'error' => $request->session()->get('error'),
                'pending_order_id' => $request->session()->get('pending_order_id'),
            ],
        ];
    }
}
