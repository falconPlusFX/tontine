<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class TontineMember extends Model
{
    protected $fillable = ['tontine_id','user_id','full_name','phone','role','status','joined_at'];
    protected function casts(): array { return ['joined_at' => 'date']; }
    public function tontine(): BelongsTo { return $this->belongsTo(Tontine::class); }
    public function user(): BelongsTo { return $this->belongsTo(User::class); }
    public function contributions(): HasMany { return $this->hasMany(Contribution::class, 'member_id'); }
    public function payoutTurns(): HasMany { return $this->hasMany(PayoutTurn::class, 'member_id'); }
}
