<?php

namespace Database\Seeders;

use App\Models\Design;
use App\Models\Project;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        // Seed users
        $admin = User::firstOrCreate(['email' => 'admin@portal.dev'], [
            'name'     => 'Admin User',
            'password' => Hash::make('Admin@1234'),
            'role'     => 'ADMIN',
        ]);

        $designer = User::firstOrCreate(['email' => 'designer@portal.dev'], [
            'name'     => 'Alex Designer',
            'password' => Hash::make('Designer@1234'),
            'role'     => 'DESIGNER',
        ]);

        $client = User::firstOrCreate(['email' => 'client@portal.dev'], [
            'name'     => 'Sam Client',
            'password' => Hash::make('Client@1234'),
            'role'     => 'CLIENT',
        ]);

        // Seed project
        $project = Project::firstOrCreate(['name' => 'Brand Redesign 2026'], [
            'description' => 'Full brand identity redesign including logo, colors, and typography.',
            'status'      => 'ACTIVE',
            'designer_id' => $designer->id,
        ]);

        $project->clients()->syncWithoutDetaching([$client->id]);

        // Seed a design
        Design::firstOrCreate(['title' => 'Homepage Wireframe', 'project_id' => $project->id], [
            'description' => 'Initial wireframe for the new homepage layout.',
            'file_url'    => 'https://via.placeholder.com/1200x800/4f46e5/ffffff?text=Homepage+Wireframe',
            'file_type'   => 'image/png',
            'version'     => 1,
            'status'      => 'PENDING',
        ]);

        $this->command->info('✅ Seeded: admin@portal.dev / Admin@1234');
        $this->command->info('✅ Seeded: designer@portal.dev / Designer@1234');
        $this->command->info('✅ Seeded: client@portal.dev / Client@1234');
    }
}
