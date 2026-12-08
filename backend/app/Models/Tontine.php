<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Tontine extends Model
{
    protected $fillable = ['name','description','type','contribution_amount','frequency','currency','start_date','end_date','additional_members_limit','duration_months','status','created_by','settings'];
    protected function casts(): array { return ['contribution_amount' => 'integer', 'additional_members_limit' => 'integer', 'duration_months' => 'integer', 'start_date' => 'date', 'end_date' => 'date', 'settings' => 'array']; }
    public function creator(): BelongsTo { return $this->belongsTo(User::class, 'created_by'); }
    public function members(): HasMany { return $this->hasMany(TontineMember::class); }
    public function periods(): HasMany { return $this->hasMany(ContributionPeriod::class); }
    public function contributions(): HasMany { return $this->hasMany(Contribution::class); }
    public function payoutTurns(): HasMany { return $this->hasMany(PayoutTurn::class); }
    public function payouts(): HasMany { return $this->hasMany(Payout::class); }
}
