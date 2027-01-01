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
        'is_active',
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
            'is_active'         => 'boolean',
        ];
    }

    // ── Roles ──────────────────────────────────────────────────────────────

    public function isAdmin(): bool    { return $this->role === 'ADMIN' || $this->hasRole('super_admin') || $this->hasRole('agency_admin'); }
    public function isDesigner(): bool { return $this->role === 'DESIGNER' || $this->hasRole('designer'); }
    public function isClient(): bool   { return $this->role === 'CLIENT' || $this->hasRole('client_admin') || $this->hasRole('client_reviewer'); }

    public function roles(): BelongsToMany
    {
        return $this->belongsToMany(Role::class, 'user_roles')->withTimestamps();
    }

    public function hasRole(string $slug): bool
    {
        return $this->roles()->where('slug', $slug)->exists();
    }

    public function hasPermission(string $permissionSlug): bool
    {
        if ($this->role === 'ADMIN' || $this->hasRole('super_admin')) {
            return true;
        }

        return $this->roles()
            ->whereHas('permissions', fn ($q) => $q->where('slug', $permissionSlug))
            ->exists();
    }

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
