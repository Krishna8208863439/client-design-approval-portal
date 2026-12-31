<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;

class User extends Authenticatable
{
    use HasApiTokens, HasFactory, Notifiable;

    protected $fillable = [
        'name',
        'email',
        'password',
        'role',       // ADMIN | DESIGNER | CLIENT
        'image',
    ];

    protected $hidden = [
        'password',
        'remember_token',
    ];

    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password'          => 'hashed',
        ];
    }

    // ── Roles ──────────────────────────────────────────────────────────────

    public function isAdmin(): bool    { return $this->role === 'ADMIN'; }
    public function isDesigner(): bool { return $this->role === 'DESIGNER'; }
    public function isClient(): bool   { return $this->role === 'CLIENT'; }

    // ── Relationships ───────────────────────────────────────────────────────

    /** Projects this user designed */
    public function designedProjects(): HasMany
    {
        return $this->hasMany(Project::class, 'designer_id');
    }

    /** Projects this user is a client on */
    public function clientProjects(): BelongsToMany
    {
        return $this->belongsToMany(Project::class, 'project_clients');
    }

    public function comments(): HasMany
    {
        return $this->hasMany(Comment::class, 'author_id');
    }

    public function notifications(): HasMany
    {
        return $this->hasMany(PortalNotification::class);
    }
}
