<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class DashboardController extends Controller
{
    public function __invoke(Request $request)
    {
        $tontineIds = $request->user()->memberships()->where('status','active')->pluck('tontine_id');
        $tontines = \App\Models\Tontine::whereIn('id', $tontineIds)
            ->withCount(['members as members_count' => fn($query) => $query->where('status', 'active')])
            ->withCount(['members as additional_members_count' => fn($query) => $query->where('status', 'active')->where('role', '!=', 'manager')])
            ->get();
        return response()->json([
            'currency' => 'XOF',
            'tontines_count' => $tontines->count(),
            'memberships' => $tontines,
            'expected_amount' => (int) DB::table('contribution_periods')
                ->join('tontine_members', 'tontine_members.tontine_id', '=', 'contribution_periods.tontine_id')
                ->whereIn('contribution_periods.tontine_id', $tontineIds)
                ->where('tontine_members.status', 'active')
                ->where('tontine_members.role', '!=', 'manager')
                ->sum('contribution_periods.expected_amount'),
            'collected_amount' => (int) \App\Models\Contribution::whereIn('tontine_id', $tontineIds)->where('status','confirmed')->sum('amount'),
            'distributed_amount' => (int) \App\Models\Payout::whereIn('tontine_id', $tontineIds)->sum('amount'),
        ]);
    }
}
