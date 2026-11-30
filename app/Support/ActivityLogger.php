<?php

namespace App\Support;

use App\Models\ActivityLog;
use App\Models\User;
use Illuminate\Support\Facades\Log;

class ActivityLogger
{
    public static function record(
        ?User $actor,
        string $category,
        string $action,
        string $title,
        ?string $description = null,
        ?int $targetUserId = null,
        ?string $subjectType = null,
        ?int $subjectId = null,
        array $metadata = []
    ): ?ActivityLog {
        try {
            return ActivityLog::create([
                'user_id' => $actor?->id,
                'actor_name' => $actor?->name ?? 'Sistem',
                'actor_role' => $actor?->role ?? 'system',
                'target_user_id' => $targetUserId,
                'category' => $category,
                'action' => $action,
                'title' => $title,
                'description' => $description,
                'subject_type' => $subjectType,
                'subject_id' => $subjectId,
                'metadata' => ! empty($metadata) ? $metadata : null,
            ]);
        } catch (\Throwable $e) {
            Log::warning('ActivityLogger failed: ' . $e->getMessage());
            return null;
        }
    }
}
