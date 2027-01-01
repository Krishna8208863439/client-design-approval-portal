<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use LogicException;

class DesignVersion extends Model
{
    use HasFactory;

    public const UPDATED_AT = null;

    protected $fillable = [
        'design_id',
        'version_number',
        'label',
        'changelog',
        'created_by',
        'is_locked',
    ];

    protected function casts(): array
    {
        return [
            'version_number' => 'integer',
            'is_locked'      => 'boolean',
            'created_at'     => 'datetime',
        ];
    }

    protected static function booted(): void
    {
        static::updating(function (DesignVersion $version) {
            if ($version->getOriginal('is_locked')) {
                throw new LogicException('Design versions are immutable once locked.');
            }
        });
    }

    public function design(): BelongsTo
    {
        return $this->belongsTo(Design::class);
    }

    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    public function files(): HasMany
    {
        return $this->hasMany(DesignFile::class);
    }
}
