<?php

namespace App\Services;

use App\Models\AuditLog;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\Auth;

class AuditService
{
    public function record(string $action, Model $subject, ?array $before = null, ?array $after = null, ?int $tontineId = null): void
    {
        AuditLog::create([
            'actor_id' => Auth::id(),
            'tontine_id' => $tontineId,
            'action' => $action,
            'entity_type' => $subject::class,
            'entity_id' => $subject->getKey(),
            'old_values' => $before,
            'new_values' => $after,
            'ip_address' => request()->ip(),
            'created_at' => now(),
        ]);
    }
}
