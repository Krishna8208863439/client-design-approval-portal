<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class DesignFile extends Model
{
    use HasFactory;

    protected $fillable = [
        'design_version_id',
        'original_name',
        'storage_disk',
        'storage_path',
        'url',
        'mime_type',
        'file_size',
        'checksum',
        'is_primary',
    ];

    protected function casts(): array
    {
        return [
            'file_size'  => 'integer',
            'is_primary' => 'boolean',
        ];
    }

    public function version(): BelongsTo
    {
        return $this->belongsTo(DesignVersion::class, 'design_version_id');
    }
}
