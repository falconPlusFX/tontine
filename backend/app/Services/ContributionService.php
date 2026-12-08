<?php

namespace App\Services;

use App\Models\Contribution;
use App\Models\ContributionPeriod;
use App\Models\TontineMember;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class ContributionService
{
    public function record(array $data, int $actorId): Contribution
    {
        return DB::transaction(function () use ($data, $actorId) {
            if (!empty($data['idempotency_key'])) {
                $existing = Contribution::where('idempotency_key', $data['idempotency_key'])->first();
                if ($existing) return $existing;
            }

            $period = ContributionPeriod::query()->lockForUpdate()->findOrFail($data['period_id']);
            $member = TontineMember::query()->lockForUpdate()->findOrFail($data['member_id']);

            if ($period->tontine_id !== (int) $data['tontine_id'] || $member->tontine_id !== (int) $data['tontine_id']) {
                throw ValidationException::withMessages(['tontine_id' => 'La période et le membre doivent appartenir à cette tontine.']);
            }
            if ($member->status !== 'active') {
                throw ValidationException::withMessages(['member_id' => 'Ce membre n’est pas actif.']);
            }
            if ($member->role === 'manager') {
                throw ValidationException::withMessages(['member_id' => 'Le gestionnaire ne fait pas partie des participants cotisants.']);
            }

            $expected = (int) $period->expected_amount;
            $paid = (int) Contribution::where('period_id', $period->id)->where('member_id', $member->id)->where('status', 'confirmed')->sum('amount');
            $amount = (int) $data['amount'];

            if ($amount <= 0 || ($paid + $amount) > $expected) {
                throw ValidationException::withMessages(['amount' => 'Montant invalide : le paiement dépasse le reste à payer.']);
            }

            $contribution = Contribution::create([
                ...$data,
                'recorded_by' => $actorId,
                'paid_at' => $data['paid_at'] ?? now(),
                'status' => 'confirmed',
            ]);

            app(AuditService::class)->record('contribution.recorded', $contribution, null, $contribution->toArray(), $period->tontine_id);
            return $contribution->load(['member','period']);
        }, 3);
    }

    public function reverse(Contribution $contribution, int $actorId, string $reason): Contribution
    {
        return DB::transaction(function () use ($contribution, $actorId, $reason) {
            $locked = Contribution::query()->lockForUpdate()->findOrFail($contribution->id);
            if ($locked->status !== 'confirmed') {
                throw ValidationException::withMessages(['contribution' => 'Cette cotisation n’est pas annulable.']);
            }
            $locked->update(['status' => 'reversed']);
            $reversal = Contribution::create([
                'tontine_id' => $locked->tontine_id,
                'period_id' => $locked->period_id,
                'member_id' => $locked->member_id,
                'recorded_by' => $actorId,
                'amount' => -1 * abs((int) $locked->amount),
                'payment_method' => $locked->payment_method,
                'paid_at' => now(),
                'status' => 'reversal',
                'reversal_of_id' => $locked->id,
                'notes' => $reason,
            ]);
            app(AuditService::class)->record('contribution.reversed', $reversal, $locked->toArray(), $reversal->toArray(), $locked->tontine_id);
            return $reversal;
        }, 3);
    }
}
