<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasOne;

class PayoutTurn extends Model
{
    protected $fillable = ['tontine_id','member_id','turn_number','planned_date','status'];
    protected function casts(): array { return ['planned_date' => 'date']; }
    public function tontine(): BelongsTo { return $this->belongsTo(Tontine::class); }
    public function member(): BelongsTo { return $this->belongsTo(TontineMember::class, 'member_id'); }
    public function payout(): HasOne { return $this->hasOne(Payout::class); }
}
