<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Contribution;
use App\Models\Payout;
use App\Models\PayoutTurn;
use App\Models\Tontine;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class PayoutController extends Controller
{
    public function index(Request $request, Tontine $tontine)
    {
        $this->authorize('view', $tontine);
        return $tontine->payoutTurns()->with(['member','payout'])->orderBy('turn_number')->paginate(150);
    }

    public function storeTurn(Request $request, Tontine $tontine)
    {
        $this->authorize('manageMembers', $tontine);
        if ($tontine->type === 'rotative') {
            throw ValidationException::withMessages([
                'turn_number' => 'Les tours d’une tontine rotative sont attribués selon l’ordre d’ajout des participants.',
            ]);
        }

        $turnNumberRules = ['required', 'integer', 'min:1', Rule::unique('payout_turns', 'turn_number')->where('tontine_id', $tontine->id)];
        if ($tontine->duration_months !== null) {
            $turnNumberRules[] = 'max:'.$tontine->duration_months;
        }
        $data = $request->validate([
            'member_id' => ['required','exists:tontine_members,id'],
            'turn_number' => $turnNumberRules,
            'planned_date' => ['nullable','date'],
        ]);
        abort_unless($tontine->members()->whereKey($data['member_id'])->where('status','active')->exists(), 422, 'Membre non actif dans cette tontine.');
        abort_unless(
            $tontine->members()->whereKey($data['member_id'])->where('role', '!=', 'manager')->exists(),
            422,
            'Le gestionnaire ne peut pas recevoir un tour de distribution.',
        );
        abort_if(
            $tontine->payoutTurns()->where('member_id', $data['member_id'])->exists(),
            422,
            'Ce participant a déjà un tour de distribution.',
        );
        $turn = $tontine->payoutTurns()->create([...$data, 'status' => 'pending']);
        return response()->json($turn, 201);
    }

    public function selectBeneficiary(Request $request, PayoutTurn $payoutTurn)
    {
        $this->authorize('confirmPayout', $payoutTurn->tontine);
        $data = $request->validate([
            'member_id' => ['required','integer','exists:tontine_members,id'],
        ]);

        return DB::transaction(function () use ($payoutTurn, $data) {
            $turns = PayoutTurn::query()
                ->where('tontine_id', $payoutTurn->tontine_id)
                ->orderBy('turn_number')
                ->lockForUpdate()
                ->get();
            $turn = $turns->firstWhere('id', $payoutTurn->id);
            abort_if(!$turn, 404);
            $turn->load('tontine');

            if ($turn->tontine->type !== 'rotative') {
                throw ValidationException::withMessages([
                    'beneficiary' => 'Le choix manuel du bénéficiaire est réservé aux tontines rotatives.',
                ]);
            }
            if (!in_array($turn->status, ['pending', 'selected'], true) || $turn->payout()->exists()) {
                throw ValidationException::withMessages(['beneficiary' => 'Ce tour ne peut plus être modifié.']);
            }

            $this->ensurePreviousTurnsPaid($turn);
            $this->rotativePot($turn);

            $recipient = $turn->tontine->members()
                ->whereKey($data['member_id'])
                ->where('status', 'active')
                ->where('role', '!=', 'manager')
                ->first();
            if (!$recipient) {
                throw ValidationException::withMessages([
                    'member_id' => 'Le bénéficiaire doit être un participant actif de cette tontine.',
                ]);
            }
            if ($turn->tontine->payouts()->where('member_id', $recipient->id)->exists()) {
                throw ValidationException::withMessages([
                    'member_id' => 'Ce participant a déjà reçu une cagnotte dans cette tontine.',
                ]);
            }

            if ((int) $turn->member_id !== (int) $recipient->id) {
                $recipientTurn = $turns->firstWhere('member_id', $recipient->id);
                if (!$recipientTurn || $recipientTurn->status !== 'pending' || $recipientTurn->turn_number <= $turn->turn_number) {
                    throw ValidationException::withMessages([
                        'member_id' => 'Choisissez un participant qui n’a pas encore reçu sa cagnotte.',
                    ]);
                }

                $recipientTurn->update(['member_id' => $turn->member_id]);
                $turn->member_id = $recipient->id;
            }

            $turn->update(['status' => 'selected']);

            return response()->json([
                'data' => $turn->tontine->payoutTurns()
                    ->with(['member', 'payout'])
                    ->orderBy('turn_number')
                    ->get(),
            ]);
        }, 3);
    }

    public function confirm(Request $request, PayoutTurn $payoutTurn)
    {
        $this->authorize('confirmPayout', $payoutTurn->tontine);
        $data = $request->validate([
            'amount' => ['required','integer','min:1'],
            'payment_method' => ['required','in:cash,orange_money,moov_money,bank,other'],
            'reference' => ['nullable','string','max:120'],
            'notes' => ['nullable','string','max:1000'],
        ]);

        return DB::transaction(function () use ($request, $payoutTurn, $data) {
            $turn = PayoutTurn::query()->lockForUpdate()->findOrFail($payoutTurn->id);
            $requiredStatus = $turn->tontine->type === 'rotative' ? 'selected' : 'pending';
            if ($turn->status !== $requiredStatus || $turn->payout()->exists()) {
                throw ValidationException::withMessages(['payout' => 'Ce tour est déjà traité.']);
            }
            $this->ensurePreviousTurnsPaid($turn);

            if ($turn->tontine->type === 'rotative') {
                if (!$turn->tontine->members()
                    ->whereKey($turn->member_id)
                    ->where('status', 'active')
                    ->where('role', '!=', 'manager')
                    ->exists()) {
                    throw ValidationException::withMessages([
                        'payout' => 'Le bénéficiaire doit être un participant actif de cette tontine.',
                    ]);
                }

                $expectedPot = $this->rotativePot($turn);
                if ((int) $data['amount'] !== $expectedPot) {
                    throw ValidationException::withMessages([
                        'amount' => 'Le montant distribué doit correspondre à la cagnotte mensuelle complète.',
                    ]);
                }
            }

            $collected = (int) $turn->tontine->contributions()->where('status','confirmed')->sum('amount');
            $distributed = (int) $turn->tontine->payouts()->sum('amount');
            if ($data['amount'] > ($collected - $distributed)) {
                throw ValidationException::withMessages(['amount' => 'La distribution dépasse le montant disponible.']);
            }
            $payout = Payout::create([
                'tontine_id' => $turn->tontine_id, 'payout_turn_id' => $turn->id,
                'member_id' => $turn->member_id, ...$data, 'paid_at' => now(),
                'confirmed_by' => $request->user()->id,
            ]);
            $turn->update(['status' => 'paid']);
            return response()->json($payout, 201);
        }, 3);
    }

    private function ensurePreviousTurnsPaid(PayoutTurn $turn): void
    {
        if ($turn->tontine->payoutTurns()
            ->where('turn_number', '<', $turn->turn_number)
            ->where('status', '!=', 'paid')
            ->exists()) {
            throw ValidationException::withMessages(['payout' => 'Les tours doivent être distribués dans l’ordre prévu.']);
        }
    }

    private function rotativePot(PayoutTurn $turn): int
    {
        $tontine = $turn->tontine;
        $participants = $tontine->members()
            ->where('status', 'active')
            ->where('role', '!=', 'manager')
            ->get(['id']);

        if ($participants->count() !== (int) $tontine->duration_months) {
            throw ValidationException::withMessages([
                'payout' => 'Ajoutez tous les participants prévus avant de lancer les distributions.',
            ]);
        }
        if (!$turn->planned_date) {
            throw ValidationException::withMessages([
                'payout' => 'Aucune cotisation mensuelle ne correspond à la date de ce tour.',
            ]);
        }

        $period = $tontine->periods()
            ->whereDate('due_date', $turn->planned_date)
            ->first();
        if (!$period) {
            throw ValidationException::withMessages([
                'payout' => 'Aucune cotisation mensuelle ne correspond à la date de ce tour.',
            ]);
        }

        $paidByMember = Contribution::query()
            ->where('period_id', $period->id)
            ->whereIn('member_id', $participants->pluck('id'))
            ->where('status', 'confirmed')
            ->select('member_id', DB::raw('SUM(amount) as paid_amount'))
            ->groupBy('member_id')
            ->pluck('paid_amount', 'member_id');
        foreach ($participants as $participant) {
            if ((int) $paidByMember->get($participant->id, 0) < (int) $period->expected_amount) {
                throw ValidationException::withMessages([
                    'payout' => 'Chaque participant doit avoir payé sa cotisation du mois avant la distribution.',
                ]);
            }
        }

        return (int) $period->expected_amount * $participants->count();
    }
}
