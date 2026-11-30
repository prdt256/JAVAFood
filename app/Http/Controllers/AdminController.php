<?php

namespace App\Http\Controllers;

use App\Models\ActivityLog;
use App\Models\Category;
use App\Models\CulinarySpot;
use App\Models\Review;
use App\Models\SupportMessage;
use App\Models\Tag;
use App\Models\Transaction;
use App\Models\User;
use App\Support\ActivityLogger;
use App\Support\MembershipPlanCatalog;
use App\Support\PanelNotifier;
use App\Support\TransactionApprovalService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Inertia\Inertia;

class AdminController extends Controller
{
    /**
     * Admin dashboard with stats, moderation, user role control, and live CS inbox.
     */
    public function dashboard(Request $request)
    {
        $tab = $request->get('tab', 'overview');

        $users = User::orderByDesc('created_at')
            ->get(['id', 'name', 'email', 'role', 'subscription_tier', 'subscription_plan', 'created_at']);

        $merchants = $users
            ->filter(fn (User $u) => in_array($u->role, ['merchant', 'admin'], true))
            ->map(fn (User $u) => ['id' => $u->id, 'name' => $u->name, 'email' => $u->email, 'role' => $u->role])
            ->values()
            ->all();

        $rawMessages = SupportMessage::with('user:id,name,email,role,subscription_tier')
            ->whereNotNull('user_id')
            ->orderBy('created_at', 'asc')
            ->get();

        $supportThreads = $rawMessages
            ->groupBy('user_id')
            ->map(function ($msgs) {
                $last = $msgs->last();
                $threadUser = $last?->user;
                if (!$threadUser) {
                    return null;
                }

                return [
                    'user_id' => $threadUser->id,
                    'user_name' => $threadUser->name,
                    'user_email' => $threadUser->email,
                    'user_role' => $threadUser->role,
                    'subscription_tier' => $threadUser->subscription_tier,
                    'awaiting_reply' => $last->topic !== 'Balasan Kurator / Admin',
                    'last_message' => $last->message,
                    'last_at' => $last->created_at?->format('d M Y, H:i'),
                    'last_timestamp' => $last->created_at?->timestamp ?? 0,
                    'messages' => $msgs->slice(-30)->map(fn (SupportMessage $m) => [
                        'id' => $m->id,
                        'sender_type' => $m->sender_type,
                        'topic' => $m->topic,
                        'message' => $m->message,
                        'created_at' => $m->created_at?->format('d M H:i'),
                    ])->values()->all(),
                ];
            })
            ->filter()
            ->sortByDesc('last_timestamp')
            ->values()
            ->all();

        $openSupportCount = collect($supportThreads)->where('awaiting_reply', true)->count();

        $transactions = Transaction::with([
            'user:id,name,email,role',
            'culinarySpot:id,name',
            'approvedBy:id,name',
        ])
            ->orderByRaw("CASE WHEN status = 'pending' THEN 0 WHEN status = 'paid' THEN 1 ELSE 2 END")
            ->orderByDesc('created_at')
            ->limit(150)
            ->get()
            ->map(fn (Transaction $tx) => [
                'id' => $tx->id,
                'order_id' => $tx->order_id,
                'type' => $tx->type ?: 'spot_promotion',
                'package_key' => $tx->package_key,
                'package_name' => $tx->package_name ?: ($tx->spot_id ? 'Promosi Toko' : 'Membership'),
                'duration_months' => $tx->duration_months,
                'is_extension' => (bool) $tx->is_extension,
                'status' => $tx->status,
                'amount' => (float) $tx->amount,
                'payment_method' => $tx->payment_method ?: 'Transfer Manual',
                'sender_note' => $tx->sender_note,
                'admin_note' => $tx->admin_note,
                'created_at' => $tx->created_at?->format('d M Y, H:i'),
                'paid_at' => $tx->paid_at?->format('d M Y, H:i'),
                'rejected_at' => $tx->rejected_at?->format('d M Y, H:i'),
                'user' => $tx->user ? [
                    'id' => $tx->user->id,
                    'name' => $tx->user->name,
                    'email' => $tx->user->email,
                    'role' => $tx->user->role,
                ] : null,
                'spot' => $tx->culinarySpot ? [
                    'id' => $tx->culinarySpot->id,
                    'name' => $tx->culinarySpot->name,
                ] : null,
                'approver_name' => $tx->approvedBy?->name,
            ])
            ->values()
            ->all();

        $pendingTransactionsCount = collect($transactions)->where('status', 'pending')->count();

        return Inertia::render('Admin/Dashboard', [
            'stats' => [
                'totalUsers' => $users->count(),
                'totalSpots' => CulinarySpot::approved()->count(),
                'totalReviews' => Review::count(),
                'pendingSubmissions' => CulinarySpot::where('status', 'pending')->count(),
                'pendingTransactions' => $pendingTransactionsCount,
                'openSupportThreads' => $openSupportCount,
            ],
            'pendingSpots' => CulinarySpot::where('status', 'pending')
                ->with(['category', 'submittedBy:id,name,email', 'owner:id,name,email', 'tags', 'media'])
                ->withRatingStats()
                ->orderByDesc('created_at')
                ->get(),
            'recentReviews' => Review::with(['user', 'culinarySpot'])
                ->orderByDesc('created_at')
                ->limit(50)
                ->get(),
            'allSpots' => CulinarySpot::with(['category', 'tags', 'media', 'owner:id,name,email'])
                ->withRatingStats()
                ->orderByDesc('is_promoted')
                ->orderByDesc('created_at')
                ->get(),
            'categories' => Category::all(),
            'tags' => Tag::all(),
            'closureReports' => CulinarySpot::where('status', 'pending_close')
                ->with(['category', 'submittedBy'])
                ->withRatingStats()
                ->get(),
            'users' => $users->map(fn (User $u) => [
                'id' => $u->id,
                'name' => $u->name,
                'email' => $u->email,
                'role' => $u->role,
                'subscription_tier' => $u->subscription_tier,
                'subscription_plan' => $u->subscription_plan,
                'created_at' => $u->created_at?->format('d M Y'),
            ])->values()->all(),
            'merchants' => $merchants,
            'transactions' => $transactions,
            'supportThreads' => $supportThreads,
            'activityLogs' => ActivityLog::orderByDesc('created_at')
                ->limit(150)
                ->get()
                ->map(fn (ActivityLog $log) => [
                    'id' => $log->id,
                    'actor_name' => $log->actor_name ?: 'Sistem',
                    'actor_role' => $log->actor_role,
                    'category' => $log->category,
                    'action' => $log->action,
                    'title' => $log->title,
                    'description' => $log->description,
                    'created_at' => $log->created_at?->format('d M Y, H:i'),
                ])
                ->values()
                ->all(),
            'tab' => $tab,
        ]);
    }

    /**
     * Approve a pending user/merchant transaction (Membership or Spot Promotion).
     */
    public function approveTransaction(Request $request, int $id)
    {
        $transaction = Transaction::with(['user', 'culinarySpot'])->findOrFail($id);

        if ($transaction->status === 'paid') {
            return redirect()->back()->with('success', "Transaksi {$transaction->order_id} sudah berstatus Lunas.");
        }

        $validated = $request->validate([
            'admin_note' => ['nullable', 'string', 'max:255'],
        ]);

        TransactionApprovalService::approve($transaction, $request->user(), $validated['admin_note'] ?? null);

        $itemName = $transaction->package_name ?: ($transaction->spot_id ? 'Promosi Toko' : 'Membership');
        ActivityLogger::record(
            $request->user(),
            'transaction',
            'transaction.approved',
            "Menyetujui pembayaran {$transaction->order_id}",
            "{$itemName} (Rp " . number_format((float) $transaction->amount, 0, ',', '.') . ') untuk ' . ($transaction->user?->name ?? 'User') . '.',
            $transaction->user_id,
            'Transaction',
            $transaction->id
        );

        return redirect()->back()->with(
            'success',
            "Pembayaran {$transaction->order_id} berhasil disetujui dan layanan langsung diaktifkan!"
        );
    }

    /**
     * Reject a pending user/merchant transaction.
     */
    public function rejectTransaction(Request $request, int $id)
    {
        $transaction = Transaction::with(['user', 'culinarySpot'])->findOrFail($id);

        if ($transaction->status === 'paid') {
            return redirect()->back()->withErrors(['transaction' => 'Transaksi yang sudah lunas tidak dapat ditolak.']);
        }

        $validated = $request->validate([
            'reason' => ['nullable', 'string', 'max:255'],
        ]);

        TransactionApprovalService::reject($transaction, $request->user(), $validated['reason'] ?? null);

        ActivityLogger::record(
            $request->user(),
            'transaction',
            'transaction.rejected',
            "Menolak pembayaran {$transaction->order_id}",
            ($validated['reason'] ?? 'Pembayaran ditolak oleh Admin.') . ' — Pemohon: ' . ($transaction->user?->name ?? 'User'),
            $transaction->user_id,
            'Transaction',
            $transaction->id
        );

        return redirect()->back()->with('success', "Transaksi {$transaction->order_id} telah ditolak.");
    }

    /**
     * Approve a pending spot submission.
     */
    public function approveSpot(Request $request, int $id)
    {
        $spot = CulinarySpot::whereIn('status', ['pending', 'pending_close'])->findOrFail($id);
        $spot->update(['status' => 'approved']);

        ActivityLogger::record(
            $request->user(),
            'spot',
            'spot.approved',
            "Menyetujui tempat: {$spot->name}",
            "Status tempat '{$spot->name}' diubah menjadi Tayang Publik.",
            $spot->owner_id ?: $spot->submitted_by,
            'CulinarySpot',
            $spot->id
        );

        PanelNotifier::notifyUser($spot->owner_id ?: $spot->submitted_by, [
            'category' => 'spot_approved',
            'title' => "Toko Disetujui — {$spot->name}",
            'message' => "Selamat! Pengajuan toko '{$spot->name}' telah disetujui Admin dan kini tayang publik di JAVAFood.",
            'action_url' => '/merchant/shops',
        ]);

        return redirect()->back()->with('success', 'Tempat kuliner berhasil disetujui!');
    }

    /**
     * Reject a pending spot submission.
     */
    public function rejectSpot(Request $request, int $id)
    {
        $spot = CulinarySpot::where('status', 'pending')->findOrFail($id);
        $spot->update(['status' => 'rejected']);

        ActivityLogger::record(
            $request->user(),
            'spot',
            'spot.rejected',
            "Menolak pengajuan tempat: {$spot->name}",
            "Pengajuan tempat '{$spot->name}' ditolak oleh Admin.",
            $spot->owner_id ?: $spot->submitted_by,
            'CulinarySpot',
            $spot->id
        );

        PanelNotifier::notifyUser($spot->owner_id ?: $spot->submitted_by, [
            'category' => 'spot_rejected',
            'title' => "Pengajuan Toko Ditolak — {$spot->name}",
            'message' => "Pengajuan toko '{$spot->name}' belum dapat disetujui Admin. Silakan perbaiki data toko lalu ajukan ulang.",
            'action_url' => '/merchant/shops',
        ]);

        return redirect()->back()->with('success', 'Submission ditolak.');
    }

    /**
     * Mark a spot as permanently closed.
     */
    public function markClosed(Request $request, int $id)
    {
        $spot = CulinarySpot::findOrFail($id);

        $validated = $request->validate([
            'reason' => ['nullable', 'string', 'max:255'],
        ]);

        $reason = $validated['reason'] ?? 'Ditutup oleh admin';
        $spot->update([
            'status' => 'closed',
            'closed_reason' => $reason,
        ]);

        ActivityLogger::record(
            $request->user(),
            'spot',
            'spot.closed',
            "Menandai tutup: {$spot->name}",
            "Alasan: {$reason}",
            $spot->owner_id ?: $spot->submitted_by,
            'CulinarySpot',
            $spot->id
        );

        PanelNotifier::notifyUser($spot->owner_id ?: $spot->submitted_by, [
            'category' => 'spot_rejected',
            'title' => "Toko Ditandai Tutup — {$spot->name}",
            'message' => "Admin menandai '{$spot->name}' sebagai tutup permanen. Alasan: {$reason}",
            'action_url' => '/merchant/shops',
        ]);

        return redirect()->back()->with('success', 'Tempat ditandai sebagai tutup permanen.');
    }

    /**
     * Toggle promoted ("★ Pilihan Jawa") highlight status on any spot.
     */
    public function togglePromote(Request $request, int $id)
    {
        $spot = CulinarySpot::findOrFail($id);
        $spot->update(['is_promoted' => !$spot->is_promoted]);

        ActivityLogger::record(
            $request->user(),
            'spot',
            'spot.promote_toggled',
            ($spot->is_promoted ? 'Mengaktifkan' : 'Menonaktifkan') . " promosi: {$spot->name}",
            $spot->is_promoted
                ? "{$spot->name} diangkat sebagai ★ Pilihan Jawa."
                : "Status promosi Pilihan Jawa pada {$spot->name} dinonaktifkan.",
            $spot->owner_id,
            'CulinarySpot',
            $spot->id
        );

        if ($spot->owner_id) {
            PanelNotifier::notifyUser($spot->owner_id, [
                'category' => $spot->is_promoted ? 'spot_approved' : 'status',
                'title' => ($spot->is_promoted ? 'Promosi Diaktifkan' : 'Promosi Dinonaktifkan') . " — {$spot->name}",
                'message' => $spot->is_promoted
                    ? "Admin mengaktifkan status ★ Pilihan Jawa untuk '{$spot->name}'."
                    : "Admin menonaktifkan status promosi pada '{$spot->name}'.",
                'action_url' => '/merchant/promotion',
            ]);
        }

        return redirect()->back()->with(
            'success',
            $spot->is_promoted
                ? "{$spot->name} diangkat sebagai ★ Pilihan Jawa!"
                : "Label Pilihan Jawa pada {$spot->name} dinonaktifkan."
        );
    }

    /**
     * Assign or clear a merchant owner (`owner_id`) on a culinary spot.
     */
    public function assignOwner(Request $request, int $id)
    {
        $spot = CulinarySpot::findOrFail($id);

        $validated = $request->validate([
            'owner_id' => ['nullable', 'exists:users,id'],
        ]);

        $owner = ! empty($validated['owner_id']) ? User::find($validated['owner_id']) : null;
        $spot->update(['owner_id' => $validated['owner_id'] ?? null]);

        ActivityLogger::record(
            $request->user(),
            'spot',
            'spot.owner_assigned',
            "Mengatur pemilik toko: {$spot->name}",
            $owner ? "Pemilik diatur ke {$owner->name} ({$owner->email})." : 'Kepemilikan toko dikosongkan.',
            $owner?->id,
            'CulinarySpot',
            $spot->id
        );

        return redirect()->back()->with('success', "Kepemilikan toko {$spot->name} berhasil diperbarui.");
    }

    /**
     * Update a user's role (`user`, `merchant`, `admin`).
     */
    public function updateUserRole(Request $request, int $id)
    {
        $target = User::findOrFail($id);

        if ((int) $target->id === (int) $request->user()->id) {
            return redirect()->back()->withErrors(['role' => 'Anda tidak dapat menurunkan role akun Admin yang sedang aktif.']);
        }

        $validated = $request->validate([
            'role' => ['required', 'string', 'in:user,merchant,admin'],
        ]);

        $oldRole = $target->role;
        $updates = ['role' => $validated['role']];
        if ($target->subscription_plan) {
            $updates['subscription_plan'] = MembershipPlanCatalog::normalizePlanForRole(
                $target->subscription_plan,
                $validated['role']
            );
        }

        $target->update($updates);

        ActivityLogger::record(
            $request->user(),
            'user',
            'user.role_updated',
            "Mengubah role {$target->name}",
            "Role diubah dari {$oldRole} menjadi {$validated['role']}.",
            $target->id,
            'User',
            $target->id
        );

        return redirect()->back()->with('success', "Role untuk {$target->name} berhasil diubah menjadi {$validated['role']}.");
    }

    /**
     * Send an official human Admin / Curator reply into a user's Support Chat thread.
     */
    public function replySupport(Request $request, int $userId)
    {
        $targetUser = User::findOrFail($userId);

        $validated = $request->validate([
            'message' => ['required', 'string', 'max:1000'],
        ]);

        SupportMessage::create([
            'user_id' => $targetUser->id,
            'sender_type' => 'cs',
            'topic' => 'Balasan Kurator / Admin',
            'message' => $validated['message'],
        ]);

        DB::table('notifications')->insert([
            'id' => (string) Str::uuid(),
            'type' => 'App\\Notifications\\SupportReplyNotification',
            'notifiable_type' => 'App\\Models\\User',
            'notifiable_id' => $targetUser->id,
            'data' => json_encode([
                'category' => 'support_reply',
                'title' => 'Balasan Baru dari Tim CS JAVAFood',
                'message' => Str::limit($validated['message'], 120),
            ]),
            'read_at' => null,
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        ActivityLogger::record(
            $request->user(),
            'support',
            'support.replied',
            "Membalas chat CS {$targetUser->name}",
            Str::limit($validated['message'], 140),
            $targetUser->id,
            'User',
            $targetUser->id
        );

        return redirect()->back()->with('success', "Balasan CS terkirim ke {$targetUser->name}!");
    }

    /**
     * Delete a review (moderation).
     */
    public function deleteReview(Request $request, int $id)
    {
        $review = Review::with(['user', 'culinarySpot'])->findOrFail($id);
        $spotName = $review->culinarySpot?->name ?? 'Tempat';
        $reviewerName = $review->user?->name ?? 'Pengguna';
        $ownerId = $review->culinarySpot?->owner_id;
        $review->delete();

        ActivityLogger::record(
            $request->user(),
            'review',
            'review.deleted',
            "Menghapus ulasan di {$spotName}",
            "Ulasan dari {$reviewerName} dihapus oleh Admin.",
            $ownerId,
            'Review',
            $id
        );

        return redirect()->back()->with('success', 'Review berhasil dihapus.');
    }
}
