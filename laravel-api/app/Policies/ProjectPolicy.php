<?php

namespace App\Policies;

use App\Models\Project;
use App\Models\User;

class ProjectPolicy
{
    public function viewAny(User $user): bool
    {
        return true; // scoped in controller
    }

    public function view(User $user, Project $project): bool
    {
        return $project->isMember($user);
    }

    public function create(User $user): bool
    {
        return in_array($user->role, ['ADMIN', 'DESIGNER']);
    }

    public function update(User $user, Project $project): bool
    {
        return $project->isDesigner($user);
    }

    public function delete(User $user, Project $project): bool
    {
        return $user->isAdmin();
    }

    public function manageClients(User $user, Project $project): bool
    {
        return $project->isDesigner($user);
    }
}
