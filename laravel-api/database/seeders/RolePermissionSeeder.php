<?php

namespace Database\Seeders;

use App\Models\Permission;
use App\Models\Role;
use Illuminate\Database\Seeder;

class RolePermissionSeeder extends Seeder
{
    public function run(): void
    {
        $permissions = [
            ['name' => 'Manage System Settings', 'slug' => 'settings.manage', 'group' => 'system'],
            ['name' => 'Manage Users', 'slug' => 'users.manage', 'group' => 'users'],
            ['name' => 'Invite Users', 'slug' => 'users.invite', 'group' => 'users'],
            ['name' => 'Manage Clients', 'slug' => 'clients.manage', 'group' => 'clients'],
            ['name' => 'Create Projects', 'slug' => 'projects.create', 'group' => 'projects'],
            ['name' => 'Update Projects', 'slug' => 'projects.update', 'group' => 'projects'],
            ['name' => 'View Projects', 'slug' => 'projects.view', 'group' => 'projects'],
            ['name' => 'Upload Designs', 'slug' => 'designs.upload', 'group' => 'designs'],
            ['name' => 'View Designs', 'slug' => 'designs.view', 'group' => 'designs'],
            ['name' => 'Approve Designs', 'slug' => 'designs.approve', 'group' => 'designs'],
            ['name' => 'Comment on Designs', 'slug' => 'designs.comment', 'group' => 'designs'],
        ];

        foreach ($permissions as $perm) {
            Permission::updateOrCreate(['slug' => $perm['slug']], $perm);
        }

        $roleMap = [
            'super_admin'     => ['name' => 'Super Admin', 'permissions' => array_column($permissions, 'slug')],
            'agency_admin'    => ['name' => 'Agency Admin', 'permissions' => ['users.manage', 'users.invite', 'clients.manage', 'projects.create', 'projects.update', 'projects.view', 'designs.upload', 'designs.view', 'designs.approve', 'designs.comment']],
            'project_manager' => ['name' => 'Project Manager', 'permissions' => ['users.invite', 'clients.manage', 'projects.create', 'projects.update', 'projects.view', 'designs.view', 'designs.comment']],
            'designer'        => ['name' => 'Designer', 'permissions' => ['projects.view', 'designs.upload', 'designs.view', 'designs.comment']],
            'client_admin'    => ['name' => 'Client Admin', 'permissions' => ['users.invite', 'projects.view', 'designs.view', 'designs.approve', 'designs.comment']],
            'client_reviewer' => ['name' => 'Client Reviewer', 'permissions' => ['projects.view', 'designs.view', 'designs.approve', 'designs.comment']],
        ];

        foreach ($roleMap as $slug => $config) {
            $role = Role::updateOrCreate(
                ['slug' => $slug],
                ['name' => $config['name'], 'is_system' => true]
            );

            $permissionIds = Permission::whereIn('slug', $config['permissions'])->pluck('id');
            $role->permissions()->sync($permissionIds);
        }
    }
}
