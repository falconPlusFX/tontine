<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Contribution extends Model
{
    protected $fillable = ['tontine_id','period_id','member_id','recorded_by','amount','payment_method','reference','paid_at','status','idempotency_key','reversal_of_id','notes'];
    protected function casts(): array { return ['amount' => 'integer', 'paid_at' => 'datetime']; }
    public function tontine(): BelongsTo { return $this->belongsTo(Tontine::class); }
    public function period(): BelongsTo { return $this->belongsTo(ContributionPeriod::class, 'period_id'); }
    public function member(): BelongsTo { return $this->belongsTo(TontineMember::class, 'member_id'); }
    public function recorder(): BelongsTo { return $this->belongsTo(User::class, 'recorded_by'); }
}
