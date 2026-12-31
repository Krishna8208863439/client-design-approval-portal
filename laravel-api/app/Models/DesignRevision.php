<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class DesignRevision extends Model
{
    public $timestamps = false;

    protected $fillable = [
        'design_id',
        'file_url',
        'file_type',
        'public_id',
        'version',
        'note',
        'created_at',
    ];

    public function design(): BelongsTo
    {
        return $this->belongsTo(Design::class);
    }
}
