<?php

namespace App\Policies;

use App\Models\User;
use App\Models\Tontine;
use App\Models\TontineMember;

class TontinePolicy
{
    private function member(User $user, Tontine $tontine): ?TontineMember
    {
        return $tontine->members()->where('user_id', $user->id)->where('status','active')->first();
    }
    public function view(User $user, Tontine $tontine): bool { return $user->is_platform_admin || $this->member($user, $tontine) !== null; }
    public function update(User $user, Tontine $tontine): bool { return $user->is_platform_admin || in_array($this->member($user, $tontine)?->role, ['manager'], true); }
    public function delete(User $user, Tontine $tontine): bool { return $this->update($user, $tontine); }
    public function manageMembers(User $user, Tontine $tontine): bool { return $this->update($user, $tontine) || $this->member($user, $tontine)?->role === 'treasurer'; }
    public function recordContribution(User $user, Tontine $tontine): bool { return $this->manageMembers($user, $tontine); }
    public function confirmPayout(User $user, Tontine $tontine): bool { return $this->manageMembers($user, $tontine); }
}
