<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Annotation extends Model
{
    protected $fillable = [
        'design_id', 'author_id',
        'x', 'y', 'width', 'height',
        'content', 'resolved',
    ];

    protected function casts(): array
    {
        return [
            'x'        => 'float',
            'y'        => 'float',
            'width'    => 'float',
            'height'   => 'float',
            'resolved' => 'boolean',
        ];
    }

    public function design(): BelongsTo  { return $this->belongsTo(Design::class); }
    public function author(): BelongsTo  { return $this->belongsTo(User::class, 'author_id'); }
}
