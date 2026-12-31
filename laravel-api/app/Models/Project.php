<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Project extends Model
{
    use HasFactory;

    protected $fillable = [
        'name',
        'description',
        'status',       // ACTIVE | ARCHIVED | COMPLETED
        'designer_id',
    ];

    // ── Relationships ───────────────────────────────────────────────────────

    public function designer(): BelongsTo
    {
        return $this->belongsTo(User::class, 'designer_id');
    }

    public function clients(): BelongsToMany
    {
        return $this->belongsToMany(User::class, 'project_clients');
    }

    public function designs(): HasMany
    {
        return $this->hasMany(Design::class);
    }

    // ── Helpers ─────────────────────────────────────────────────────────────

    public function isMember(User $user): bool
    {
        if ($user->isAdmin()) return true;
        if ($this->designer_id === $user->id) return true;
        return $this->clients()->where('users.id', $user->id)->exists();
    }

    public function isDesigner(User $user): bool
    {
        return $this->designer_id === $user->id || $user->isAdmin();
    }
}
