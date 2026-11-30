<?php

namespace App\Http\Controllers;

use App\Models\CulinarySpot;
use App\Models\Transaction;
use App\Support\ActivityLogger;
use App\Support\PanelNotifier;
use App\Support\TransactionApprovalService;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class TransactionController extends Controller
{
    /**
     * Submit a new Spot Promotion payment request for Admin verification & approval.
     */
    public function store(Request $request)
    {
        if (! in_array($request->user()->role ?? 'user', ['merchant', 'admin'], true)) {
            abort(403, 'Promosi tempat kuliner hanya tersedia untuk Mitra Warung dan Admin.');
        }

        $validated = $request->validate([
            'spot_id' => ['required', 'exists:culinary_spots,id'],
            'package' => ['required', 'in:basic,premium,ultra'],
            'payment_method' => ['nullable', 'string', 'max:60'],
            'sender_note' => ['nullable', 'string', 'max:180'],
        ]);

        $packages = [
            'basic' => ['amount' => 50000, 'name' => 'Promosi Silver (7 Hari)'],
            'premium' => ['amount' => 150000, 'name' => 'Promosi Gold (15 Hari)'],
            'ultra' => ['amount' => 300000, 'name' => 'Promosi Platinum (30 Hari)'],
        ];

        $pkg = $packages[$validated['package']];
        $spot = CulinarySpot::findOrFail($validated['spot_id']);

        $user = $request->user();
        if (($user->role ?? 'user') !== 'admin' && (int) $spot->owner_id !== (int) $user->id) {
            abort(403, 'Anda hanya dapat mempromosikan toko milik Anda sendiri.');
        }

        if (in_array($spot->status, ['rejected', 'closed'], true)) {
            return redirect()->back()->withErrors([
                'spot_id' => 'Toko yang ditolak atau tutup tidak dapat diajukan untuk promosi.',
            ]);
        }

        $method = $validated['payment_method'] ?: 'QRIS Manual JAVAFood';

        $transaction = Transaction::create([
            'user_id' => $request->user()->id,
            'spot_id' => $spot->id,
            'type' => 'spot_promotion',
            'package_key' => $validated['package'],
            'package_name' => $pkg['name'],
            'order_id' => 'JF-PRM-' . strtoupper(Str::random(8)),
            'status' => 'pending',
            'amount' => $pkg['amount'],
            'payment_method' => $method,
            'sender_note' => $validated['sender_note'] ?? null,
        ]);

        TransactionApprovalService::insertNotification($request->user()->id, [
            'category' => 'payment_pending',
            'title' => "Menunggu Persetujuan Admin — {$pkg['name']}",
            'message' => "Pengajuan promosi untuk '{$spot->name}' ({$transaction->order_id}) sedang diverifikasi oleh Admin JAVAFood.",
            'invoice_id' => $transaction->order_id,
            'plan_name' => "{$pkg['name']} — {$spot->name}",
            'amount' => 'Rp ' . number_format($pkg['amount'], 0, ',', '.'),
            'payment_method' => $method,
            'expires_at' => 'Menunggu Verifikasi Admin',
        ]);

        ActivityLogger::record(
            $request->user(),
            'transaction',
            'promotion.requested',
            "Mengajukan {$pkg['name']} untuk {$spot->name}",
            "Order ID {$transaction->order_id} · Rp " . number_format($pkg['amount'], 0, ',', '.') . " ({$method}). Menunggu verifikasi Admin.",
            $request->user()->id,
            'Transaction',
            $transaction->id
        );

        PanelNotifier::notifyAdmins([
            'category' => 'payment_pending',
            'title' => "Pembayaran Promosi Masuk — {$spot->name}",
            'message' => "{$request->user()->name} mengajukan {$pkg['name']} (Rp " . number_format($pkg['amount'], 0, ',', '.') . ", {$transaction->order_id}).",
            'action_url' => '/admin/dashboard?tab=transactions',
        ], $request->user()->id);

        return redirect()->route('merchant.payments')->with([
            'success' => "Pengajuan {$pkg['name']} untuk {$spot->name} berhasil dikirim (Order ID: {$transaction->order_id}). Menunggu persetujuan Admin.",
            'pending_order_id' => $transaction->order_id,
        ]);
    }

    /**
     * Legacy external webhook endpoint kept inert since all payments are verified by Admin.
     */
    public function webhookMidtrans()
    {
        return response()->json([
            'message' => 'Pembayaran kini diverifikasi langsung oleh Admin JAVAFood.',
        ], 200);
    }
}
