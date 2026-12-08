<?php

namespace App\Services;

use App\Models\Tontine;
use App\Models\TontineMember;
use Illuminate\Support\Carbon;
use Illuminate\Validation\ValidationException;

class TontineScheduleService
{
    public function ensure(Tontine $tontine): void
    {
        if ($tontine->frequency !== 'monthly' || !$tontine->duration_months) {
            return;
        }

        $startDate = Carbon::parse($tontine->start_date);
        for ($month = 0; $month < $tontine->duration_months; $month++) {
            $dueDate = $startDate->copy()->addMonthsNoOverflow($month)->toDateString();
            if (!$tontine->periods()->whereDate('due_date', $dueDate)->exists()) {
                $tontine->periods()->create([
                    'due_date' => $dueDate,
                    'label' => 'Cotisation mois '.($month + 1),
                    'expected_amount' => $tontine->contribution_amount,
                    'status' => 'open',
                ]);
            }
        }

        if ($tontine->type !== 'rotative') {
            return;
        }

        $members = $tontine->members()
            ->where('status', 'active')
            ->where('role', '!=', 'manager')
            ->orderBy('joined_at')
            ->orderBy('id')
            ->get();

        if ($members->count() > $tontine->duration_months) {
            throw ValidationException::withMessages([
                'members' => 'Le nombre de participants dépasse le nombre de mois de la tontine.',
            ]);
        }

        $turnsByMember = $tontine->payoutTurns()->get()->keyBy('member_id');
        $usedTurnNumbers = $tontine->payoutTurns()->pluck('turn_number')->all();
        $usedTurnNumbers = array_fill_keys(array_map('intval', $usedTurnNumbers), true);

        foreach ($members as $member) {
            if ($turnsByMember->has($member->id)) {
                continue;
            }

            $turnNumber = null;
            for ($candidate = 1; $candidate <= $tontine->duration_months; $candidate++) {
                if (!isset($usedTurnNumbers[$candidate])) {
                    $turnNumber = $candidate;
                    break;
                }
            }

            if ($turnNumber === null) {
                throw ValidationException::withMessages([
                    'members' => 'Aucun tour de distribution libre ne reste dans cette tontine.',
                ]);
            }

            $tontine->payoutTurns()->create([
                'member_id' => $member->id,
                'turn_number' => $turnNumber,
                'planned_date' => $startDate->copy()->addMonthsNoOverflow($turnNumber - 1)->toDateString(),
                'status' => 'pending',
            ]);
            $usedTurnNumbers[$turnNumber] = true;
        }
    }
}
