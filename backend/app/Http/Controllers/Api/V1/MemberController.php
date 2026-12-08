<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Tontine;
use App\Models\TontineMember;
use App\Services\TontineScheduleService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class MemberController extends Controller
{
    public function index(Request $request, Tontine $tontine)
    {
        $this->authorize('view', $tontine);
        return $tontine->members()->with('user')->orderBy('joined_at')->orderBy('id')->paginate(150);
    }

    public function store(Request $request, Tontine $tontine, TontineScheduleService $schedule)
    {
        $this->authorize('manageMembers', $tontine);
        $data = $request->validate([
            'full_name' => ['required','string','max:150'],
            'phone' => [
                'required',
                'string',
                'max:25',
                Rule::unique('tontine_members', 'phone')->where('tontine_id', $tontine->id),
            ],
            'user_id' => ['nullable','exists:users,id'],
            'role' => ['sometimes','in:member,treasurer'],
        ]);
        $member = DB::transaction(function () use ($tontine, $data, $schedule) {
            $lockedTontine = Tontine::query()->lockForUpdate()->findOrFail($tontine->id);
            $limit = $lockedTontine->additional_members_limit;

            if ($limit !== null) {
                $activeAdditionalMembers = $lockedTontine->members()
                    ->where('status', 'active')
                    ->where('role', '!=', 'manager')
                    ->count();

                if ($activeAdditionalMembers >= $limit) {
                    throw ValidationException::withMessages([
                        'member' => "La tontine a atteint sa limite de {$limit} membre(s), gestionnaire exclu.",
                    ]);
                }
            }

            $member = $lockedTontine->members()->create([
                ...$data,
                'role' => $data['role'] ?? 'member',
                'status' => 'active',
                'joined_at' => now(),
            ]);

            $schedule->ensure($lockedTontine);

            return $member;
        });
        return response()->json($member, 201);
    }

    public function update(Request $request, Tontine $tontine, TontineMember $member, TontineScheduleService $schedule)
    {
        $this->authorize('manageMembers', $tontine);
        abort_unless($member->tontine_id === $tontine->id, 404);
        $data = $request->validate([
            'full_name' => ['sometimes','required','string','max:150'],
            'phone' => [
                'sometimes',
                'required',
                'string',
                'max:25',
                Rule::unique('tontine_members', 'phone')
                    ->where('tontine_id', $tontine->id)
                    ->ignore($member->id),
            ],
            'role' => ['sometimes','in:member,treasurer,manager'],
            'status' => ['sometimes','in:active,suspended,left'],
        ]);

        $updatedMember = DB::transaction(function () use ($tontine, $member, $data, $schedule) {
            $lockedTontine = Tontine::query()->lockForUpdate()->findOrFail($tontine->id);
            $lockedMember = $lockedTontine->members()->lockForUpdate()->findOrFail($member->id);
            $wasActiveParticipant = $lockedMember->status === 'active' && $lockedMember->role !== 'manager';
            $willBeActiveParticipant = ($data['status'] ?? $lockedMember->status) === 'active'
                && ($data['role'] ?? $lockedMember->role) !== 'manager';

            if ($willBeActiveParticipant && !$wasActiveParticipant && $lockedTontine->additional_members_limit !== null) {
                $activeParticipants = $lockedTontine->members()
                    ->where('status', 'active')
                    ->where('role', '!=', 'manager')
                    ->where('id', '!=', $lockedMember->id)
                    ->count();

                if ($activeParticipants >= $lockedTontine->additional_members_limit) {
                    throw ValidationException::withMessages([
                        'member' => 'La tontine a atteint sa limite de participants.',
                    ]);
                }
            }

            $lockedMember->update($data);
            if ($wasActiveParticipant && !$willBeActiveParticipant) {
                $lockedMember->payoutTurns()
                    ->whereIn('status', ['pending', 'selected'])
                    ->whereDoesntHave('payout')
                    ->delete();
            }

            $schedule->ensure($lockedTontine);

            return $lockedMember->fresh();
        });

        return response()->json($updatedMember);
    }

    public function destroy(Request $request, Tontine $tontine, TontineMember $member)
    {
        $this->authorize('manageMembers', $tontine);
        abort_unless($member->tontine_id === $tontine->id, 404);
        abort_if($member->contributions()->exists(), 422, 'Un membre ayant des cotisations doit être désactivé, pas supprimé.');
        abort_if($member->payoutTurns()->exists(), 422, 'Un membre inscrit à l’ordre de distribution ne peut pas être supprimé.');
        $member->delete();
        return response()->json(['message' => 'Membre supprimé.']);
    }
}
