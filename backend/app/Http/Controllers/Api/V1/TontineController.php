<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Tontine;
use App\Models\TontineMember;
use App\Services\TontineScheduleService;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class TontineController extends Controller
{
    public function index(Request $request)
    {
        return Tontine::whereHas('members', fn($q) => $q->where('user_id', $request->user()->id)->where('status', 'active'))
            ->withCount(['members as members_count' => fn($q) => $q->where('status', 'active')])
            ->withCount(['members as additional_members_count' => fn($q) => $q->where('status', 'active')->where('role', '!=', 'manager')])
            ->withSum(['contributions as collected_amount' => fn($q) => $q->where('status', 'confirmed')], 'amount')
            ->withSum('periods as expected_amount', 'expected_amount')
            ->latest()->paginate(20)
            ->through(function ($tontine) {
                if ($tontine->expected_amount !== null) {
                    $tontine->expected_amount = (int) $tontine->expected_amount * (int) $tontine->additional_members_count;
                }
                return $tontine;
            });
    }

    public function store(Request $request)
    {
        $data = $request->validate([
            'name' => ['required','string','max:150'],
            'description' => ['nullable','string'],
            'type' => ['required','in:rotative,collective,objective'],
            'contribution_amount' => ['required','integer','min:1'],
            'frequency' => ['required','in:daily,weekly,monthly'],
            'additional_members_limit' => ['required','integer','min:1','max:120'],
            'duration_months' => ['required','integer','min:1','max:120'],
            'start_date' => ['required','date'],
            'members' => ['required','array','min:1','max:120'],
            'members.*.full_name' => ['required','string','max:150'],
            'members.*.phone' => ['required','string','max:25','distinct'],
        ]);
        if (count($data['members']) !== (int) $data['additional_members_limit']) {
            throw ValidationException::withMessages([
                'members' => 'Le nombre de participants doit correspondre au nombre attendu.',
            ]);
        }
        if (collect($data['members'])->contains(
            fn (array $member) => trim($member['phone']) === $request->user()->phone,
        )) {
            throw ValidationException::withMessages([
                'members' => 'Le gestionnaire ne peut pas être ajouté comme participant.',
            ]);
        }
        if ($data['type'] === 'rotative' && $data['frequency'] !== 'monthly') {
            throw ValidationException::withMessages([
                'frequency' => 'Une tontine rotative fonctionne par échéances mensuelles.',
            ]);
        }
        if ($data['type'] === 'rotative' && (int) $data['additional_members_limit'] !== (int) $data['duration_months']) {
            throw ValidationException::withMessages([
                'duration_months' => 'Pour une tontine rotative, le nombre de mois doit être égal au nombre de participants.',
            ]);
        }
        $data['end_date'] = Carbon::parse($data['start_date'])
            ->addMonthsNoOverflow($data['duration_months'])
            ->toDateString();
        $participants = $data['members'];
        unset($data['members']);

        return DB::transaction(function () use ($request, $data, $participants) {
            $tontine = Tontine::create([...$data, 'currency' => 'XOF', 'status' => 'active', 'created_by' => $request->user()->id]);
            TontineMember::create([
                'tontine_id' => $tontine->id, 'user_id' => $request->user()->id,
                'full_name' => $request->user()->name, 'phone' => $request->user()->phone,
                'role' => 'manager', 'status' => 'active', 'joined_at' => now(),
            ]);
            foreach ($participants as $participant) {
                TontineMember::create([
                    'tontine_id' => $tontine->id,
                    'full_name' => trim($participant['full_name']),
                    'phone' => trim($participant['phone']),
                    'role' => 'member',
                    'status' => 'active',
                    'joined_at' => now(),
                ]);
            }
            app(TontineScheduleService::class)->ensure($tontine);
            return response()->json($tontine->load('members'), 201);
        });
    }

    public function initializeSchedule(Request $request, Tontine $tontine, TontineScheduleService $schedule)
    {
        $this->authorize('view', $tontine);

        DB::transaction(function () use ($tontine, $schedule) {
            $lockedTontine = Tontine::query()->lockForUpdate()->findOrFail($tontine->id);
            $schedule->ensure($lockedTontine);
        });

        return response()->json(['message' => 'Calendrier de la tontine prêt.']);
    }

    public function show(Request $request, Tontine $tontine)
    {
        $this->authorize('view', $tontine);
        return $tontine->loadCount('members');
    }

    public function update(Request $request, Tontine $tontine)
    {
        $this->authorize('update', $tontine);
        $data = $request->validate([
            'name' => ['sometimes','string','max:150'],
            'description' => ['sometimes','nullable','string'],
            'status' => ['sometimes','in:active,paused,closed'],
            'contribution_amount' => ['sometimes','integer','min:1'],
            'frequency' => ['sometimes','in:daily,weekly,monthly'],
            'additional_members_limit' => ['sometimes','integer','min:1','max:120'],
            'duration_months' => ['sometimes','integer','min:1','max:120'],
        ]);
        $scheduleFields = ['contribution_amount', 'frequency', 'additional_members_limit', 'duration_months'];
        if (array_intersect($scheduleFields, array_keys($data))
            && ($tontine->periods()->exists() || $tontine->payoutTurns()->exists())) {
            throw ValidationException::withMessages([
                'schedule' => 'Les paramètres financiers ne peuvent pas être modifiés après la création du calendrier.',
            ]);
        }
        $memberLimit = $data['additional_members_limit'] ?? $tontine->additional_members_limit;
        $duration = $data['duration_months'] ?? $tontine->duration_months;
        $frequency = $data['frequency'] ?? $tontine->frequency;
        if ($tontine->type === 'rotative' && $frequency !== 'monthly') {
            throw ValidationException::withMessages([
                'frequency' => 'Une tontine rotative fonctionne par échéances mensuelles.',
            ]);
        }
        if ($tontine->type === 'rotative' && $memberLimit !== null && $duration !== null && (int) $memberLimit !== (int) $duration) {
            throw ValidationException::withMessages([
                'duration_months' => 'Pour une tontine rotative, le nombre de mois doit être égal au nombre de participants.',
            ]);
        }
        if ($memberLimit !== null && (int) $memberLimit < $tontine->members()
            ->where('status', 'active')
            ->where('role', '!=', 'manager')
            ->count()) {
            throw ValidationException::withMessages([
                'additional_members_limit' => 'La limite ne peut pas être inférieure au nombre de participants déjà actifs.',
            ]);
        }
        if (array_key_exists('duration_months', $data)) {
            $data['end_date'] = Carbon::parse($tontine->start_date)
                ->addMonthsNoOverflow($data['duration_months'])
                ->toDateString();
        }
        $tontine->update($data);
        return response()->json($tontine->fresh());
    }

    public function destroy(Request $request, Tontine $tontine)
    {
        $this->authorize('delete', $tontine);
        if ($tontine->contributions()->exists() || $tontine->payouts()->exists()) {
            return response()->json(['message' => 'Impossible de supprimer une tontine ayant des opérations financières.'], 422);
        }

        DB::transaction(function () use ($tontine) {
            $tontine->payoutTurns()->delete();
            $tontine->members()->delete();
            $tontine->delete();
        });

        return response()->json(['message' => 'Tontine supprimée.']);
    }
}
