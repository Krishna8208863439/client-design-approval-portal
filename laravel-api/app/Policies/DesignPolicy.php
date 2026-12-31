<?php

namespace App\Policies;

use App\Models\Design;
use App\Models\User;

class DesignPolicy
{
    public function view(User $user, Design $design): bool
    {
        return $design->project->isMember($user);
    }

    public function create(User $user): bool
    {
        return in_array($user->role, ['ADMIN', 'DESIGNER']);
    }

    public function delete(User $user, Design $design): bool
    {
        return $design->project->isDesigner($user);
    }

    public function updateStatus(User $user, Design $design): bool
    {
        if ($user->isAdmin()) return true;
        // Only assigned clients may approve/reject
        return $design->project->clients()->where('users.id', $user->id)->exists();
    }

    public function uploadRevision(User $user, Design $design): bool
    {
        return $design->project->isDesigner($user);
    }

    public function comment(User $user, Design $design): bool
    {
        return $design->project->isMember($user);
    }
}
