<?php

namespace Tests\Feature;

use App\Models\Design;
use App\Models\Project;
use App\Models\User;
use Database\Seeders\RolePermissionSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class AuthAndTenantBoundaryTest extends TestCase
{
    use RefreshDatabase;

    public function test_login_logout_and_me_flow(): void
    {
        $user = User::factory()->create([
            'password'  => Hash::make('Secret@123'),
            'is_active' => true,
        ]);

        $login = $this->postJson('/api/v1/auth/login', [
            'email'    => $user->email,
            'password' => 'Secret@123',
        ]);

        $login->assertStatus(200)->assertJsonPath('success', true);
        $token = $login->json('data.token');

        $this->withToken($token)->getJson('/api/v1/auth/me')
            ->assertStatus(200)
            ->assertJsonPath('data.email', $user->email);

        $this->withToken($token)->postJson('/api/v1/auth/logout')
            ->assertStatus(200);
    }

    public function test_deactivated_user_cannot_login(): void
    {
        $user = User::factory()->create([
            'password'  => Hash::make('Secret@123'),
            'is_active' => false,
        ]);

        $this->postJson('/api/v1/auth/login', [
            'email'    => $user->email,
            'password' => 'Secret@123',
        ])->assertStatus(403);
    }

    public function test_forgot_and_reset_password_rejects_expired_and_reused_tokens(): void
    {
        $user = User::factory()->create(['email' => 'reset@example.com']);

        // Generic response even for non-existent email
        $this->postJson('/api/v1/auth/forgot-password', ['email' => 'missing@example.com'])
            ->assertStatus(200)
            ->assertJsonPath('success', true);

        // Insert expired token
        DB::table('password_reset_tokens')->insert([
            'email'      => $user->email,
            'token'      => Hash::make('expired-token'),
            'created_at' => now()->subMinutes(61),
        ]);

        $this->postJson('/api/v1/auth/reset-password', [
            'email'                 => $user->email,
            'token'                 => 'expired-token',
            'password'              => 'NewSecret@123',
            'password_confirmation' => 'NewSecret@123',
        ])->assertStatus(422);

        // Insert valid token
        DB::table('password_reset_tokens')->updateOrInsert(
            ['email' => $user->email],
            ['token' => Hash::make('valid-token'), 'created_at' => now()]
        );

        $this->postJson('/api/v1/auth/reset-password', [
            'email'                 => $user->email,
            'token'                 => 'valid-token',
            'password'              => 'NewSecret@123',
            'password_confirmation' => 'NewSecret@123',
        ])->assertStatus(200);

        // Reused token must fail
        $this->postJson('/api/v1/auth/reset-password', [
            'email'                 => $user->email,
            'token'                 => 'valid-token',
            'password'              => 'Another@123',
            'password_confirmation' => 'Another@123',
        ])->assertStatus(422);
    }

    public function test_user_cannot_escalate_own_role_via_profile(): void
    {
        $client = User::factory()->create(['role' => 'CLIENT']);

        $this->actingAs($client, 'sanctum')
            ->patchJson('/api/v1/profile', [
                'name' => 'Updated Name',
                'role' => 'ADMIN',
            ])
            ->assertStatus(200);

        $this->assertEquals('CLIENT', $client->fresh()->role);
    }

    public function test_rbac_seeder_populates_all_six_roles(): void
    {
        $this->seed(RolePermissionSeeder::class);

        $this->assertDatabaseHas('roles', ['slug' => 'super_admin']);
        $this->assertDatabaseHas('roles', ['slug' => 'agency_admin']);
        $this->assertDatabaseHas('roles', ['slug' => 'project_manager']);
        $this->assertDatabaseHas('roles', ['slug' => 'designer']);
        $this->assertDatabaseHas('roles', ['slug' => 'client_admin']);
        $this->assertDatabaseHas('roles', ['slug' => 'client_reviewer']);
    }

    public function test_client_cannot_access_another_clients_project_or_design(): void
    {
        $designer = User::factory()->create(['role' => 'DESIGNER']);
        $clientA = User::factory()->create(['role' => 'CLIENT']);
        $clientB = User::factory()->create(['role' => 'CLIENT']);

        $projectB = Project::factory()->create(['designer_id' => $designer->id]);
        $projectB->clients()->attach($clientB->id);

        $designB = Design::create([
            'title'      => 'Confidential Design',
            'project_id' => $projectB->id,
            'image_url'  => 'https://example.com/design.png',
            'status'     => 'PENDING',
        ]);

        $this->actingAs($clientA, 'sanctum')
            ->getJson("/api/v1/projects/{$projectB->id}")
            ->assertStatus(403);

        $this->actingAs($clientA, 'sanctum')
            ->getJson("/api/v1/designs/{$designB->id}")
            ->assertStatus(403);
    }
}
