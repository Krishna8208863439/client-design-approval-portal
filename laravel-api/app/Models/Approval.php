<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Approval extends Model
{
    protected $fillable = ['design_id', 'version', 'user_id', 'decision', 'note'];

    public function design(): BelongsTo { return $this->belongsTo(Design::class); }
    public function user(): BelongsTo   { return $this->belongsTo(User::class); }
}
