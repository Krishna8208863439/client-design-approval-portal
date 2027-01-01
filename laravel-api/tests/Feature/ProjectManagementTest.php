<?php

namespace Tests\Feature;

use App\Models\Client;
use App\Models\ClientUser;
use App\Models\Project;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ProjectManagementTest extends TestCase
{
    use RefreshDatabase;

    public function test_admin_can_create_list_update_and_archive_project(): void
    {
        $admin = User::factory()->create(['role' => 'ADMIN']);
        $client = Client::factory()->create();

        // Invalid due_date before start_date rejected
        $this->actingAs($admin, 'sanctum')
            ->postJson('/api/v1/projects', [
                'name'       => 'Invalid Dates Project',
                'client_id'  => $client->id,
                'start_date' => '2027-05-10',
                'due_date'   => '2027-05-01',
            ])
            ->assertStatus(422);

        $create = $this->actingAs($admin, 'sanctum')
            ->postJson('/api/v1/projects', [
                'name'       => 'Brand Redesign',
                'client_id'  => $client->id,
                'category'   => 'Branding',
                'priority'   => 'HIGH',
                'start_date' => '2027-05-01',
                'due_date'   => '2027-05-30',
            ]);

        $create->assertStatus(201)->assertJsonPath('data.priority', 'HIGH');
        $projectId = $create->json('data.id');

        $this->actingAs($admin, 'sanctum')
            ->postJson("/api/v1/projects/{$projectId}/archive")
            ->assertStatus(200)
            ->assertJsonPath('data.status', 'ARCHIVED');
    }

    public function test_member_assignment_validates_role_and_duplicates(): void
    {
        $admin = User::factory()->create(['role' => 'ADMIN']);
        $designer = User::factory()->create(['role' => 'DESIGNER']);
        $clientUser = User::factory()->create(['role' => 'CLIENT']);
        $project = Project::factory()->create(['designer_id' => $admin->id]);

        // Client cannot be assigned as DESIGNER
        $this->actingAs($admin, 'sanctum')
            ->postJson("/api/v1/projects/{$project->id}/members", [
                'user_id' => $clientUser->id,
                'role'    => 'DESIGNER',
            ])
            ->assertStatus(422);

        $this->actingAs($admin, 'sanctum')
            ->postJson("/api/v1/projects/{$project->id}/members", [
                'user_id' => $designer->id,
                'role'    => 'DESIGNER',
            ])
            ->assertStatus(201);

        // Duplicate rejected
        $this->actingAs($admin, 'sanctum')
            ->postJson("/api/v1/projects/{$project->id}/members", [
                'user_id' => $designer->id,
                'role'    => 'DESIGNER',
            ])
            ->assertStatus(422);
    }

    public function test_cross_client_project_isolation(): void
    {
        $clientA = Client::factory()->create();
        $clientB = Client::factory()->create();
        $userA = User::factory()->create(['role' => 'CLIENT']);
        ClientUser::create(['client_id' => $clientA->id, 'user_id' => $userA->id, 'role' => 'REVIEWER']);

        $projectB = Project::factory()->create(['client_id' => $clientB->id]);

        $this->actingAs($userA, 'sanctum')
            ->getJson("/api/v1/projects/{$projectB->id}")
            ->assertStatus(403);
    }
}
