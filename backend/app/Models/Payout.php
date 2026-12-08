<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Payout extends Model
{
    protected $fillable = ['tontine_id','payout_turn_id','member_id','amount','payment_method','reference','paid_at','confirmed_by','notes'];
    protected function casts(): array { return ['amount' => 'integer', 'paid_at' => 'datetime']; }
    public function tontine(): BelongsTo { return $this->belongsTo(Tontine::class); }
    public function turn(): BelongsTo { return $this->belongsTo(PayoutTurn::class, 'payout_turn_id'); }
    public function member(): BelongsTo { return $this->belongsTo(TontineMember::class, 'member_id'); }
}
