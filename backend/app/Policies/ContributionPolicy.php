<?php

namespace App\Policies;

use App\Models\User;
use App\Models\Contribution;

class ContributionPolicy
{
    public function reverse(User $user, Contribution $contribution): bool
    {
        return $user->is_platform_admin || $contribution->tontine->members()
            ->where('user_id', $user->id)->whereIn('role', ['manager','treasurer'])->where('status','active')->exists();
    }
}
