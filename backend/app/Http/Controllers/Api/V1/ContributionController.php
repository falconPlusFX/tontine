<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Contribution;
use App\Models\Tontine;
use App\Services\ContributionService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

class ContributionController extends Controller
{
    public function periods(Request $request, Tontine $tontine)
    {
        $this->authorize('view', $tontine);

        $periods = $tontine->periods()
            ->where('status', 'open')
            ->orderBy('due_date')
            ->get(['id', 'label', 'due_date', 'expected_amount']);
        $paymentsByPeriod = collect();

        if ($request->boolean('include_payments') && $periods->isNotEmpty()) {
            $paymentsByPeriod = DB::table('contributions')
                ->select('period_id', 'member_id', DB::raw('SUM(amount) as paid_amount'))
                ->whereIn('period_id', $periods->pluck('id'))
                ->where('status', 'confirmed')
                ->groupBy('period_id', 'member_id')
                ->get()
                ->groupBy('period_id');
        }

        return response()->json([
            'data' => $periods->map(function ($period) use ($paymentsByPeriod, $request) {
                return [
                    ...$period->toArray(),
                    'payments' => $request->boolean('include_payments')
                        ? $paymentsByPeriod->get($period->id, collect())->map(fn($payment) => [
                            'member_id' => (int) $payment->member_id,
                            'amount' => (int) $payment->paid_amount,
                        ])->values()
                        : [],
                ];
            }),
        ]);
    }

    public function storePeriod(Request $request, Tontine $tontine)
    {
        $this->authorize('recordContribution', $tontine);
        abort_unless($tontine->status === 'active', 422, 'Une période ne peut être créée que pour une tontine active.');

        $data = $request->validate([
            'label' => ['required', 'string', 'max:100'],
            'due_date' => [
                'required',
                'date',
                Rule::unique('contribution_periods', 'due_date')->where('tontine_id', $tontine->id),
            ],
        ], [
            'due_date.unique' => 'Une période existe déjà pour cette date.',
        ]);

        $period = $tontine->periods()->create([
            ...$data,
            'expected_amount' => $tontine->contribution_amount,
        ]);

        return response()->json($period, 201);
    }

    public function index(Request $request, Tontine $tontine)
    {
        $this->authorize('view', $tontine);
        return $tontine->contributions()->with(['member','period','recorder'])->latest('paid_at')->paginate(30);
    }

    public function store(Request $request, ContributionService $service)
    {
        $data = $request->validate([
            'tontine_id' => ['required','exists:tontines,id'],
            'period_id' => ['required','exists:contribution_periods,id'],
            'member_id' => ['required','exists:tontine_members,id'],
            'amount' => ['required','integer','min:1'],
            'payment_method' => ['required','in:cash,orange_money,moov_money,bank,other'],
            'reference' => ['nullable','string','max:120'],
            'paid_at' => ['nullable','date'],
            'notes' => ['nullable','string','max:1000'],
            'idempotency_key' => ['nullable','string','max:100','unique:contributions,idempotency_key'],
        ]);
        $tontine = Tontine::findOrFail($data['tontine_id']);
        $this->authorize('recordContribution', $tontine);
        $contribution = $service->record($data, $request->user()->id);
        return response()->json($contribution, 201);
    }

    public function reverse(Request $request, Contribution $contribution, ContributionService $service)
    {
        $this->authorize('reverse', $contribution);
        $data = $request->validate(['reason' => ['required','string','min:5','max:500']]);
        return response()->json($service->reverse($contribution, $request->user()->id, $data['reason']));
    }
}
