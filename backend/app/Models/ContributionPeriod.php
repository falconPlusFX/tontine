<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class ContributionPeriod extends Model
{
    protected $fillable = ['tontine_id','label','due_date','expected_amount','status'];
    protected function casts(): array { return ['due_date' => 'date', 'expected_amount' => 'integer']; }
    public function tontine(): BelongsTo { return $this->belongsTo(Tontine::class); }
    public function contributions(): HasMany { return $this->hasMany(Contribution::class, 'period_id'); }
}
