<?php

namespace Tests\Feature;

use App\Models\Client;
use App\Models\ClientUser;
use App\Models\Design;
use App\Models\Project;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ClientManagementTest extends TestCase
{
    use RefreshDatabase;

    public function test_admin_can_create_list_update_and_deactivate_client(): void
    {
        $admin = User::factory()->create(['role' => 'ADMIN']);

        $create = $this->actingAs($admin, 'sanctum')
            ->postJson('/api/v1/clients', [
                'name'          => 'Acme Studio',
                'slug'          => 'acme-studio',
                'company_email' => 'hello@acme.test',
            ]);

        $create->assertStatus(201)->assertJsonPath('data.slug', 'acme-studio');
        $clientId = $create->json('data.id');

        // Duplicate slug rejected
        $this->actingAs($admin, 'sanctum')
            ->postJson('/api/v1/clients', [
                'name' => 'Acme Duplicate',
                'slug' => 'acme-studio',
            ])
            ->assertStatus(422);

        // List with search & pagination
        $this->actingAs($admin, 'sanctum')
            ->getJson('/api/v1/clients?search=Acme&per_page=10')
            ->assertStatus(200)
            ->assertJsonPath('meta.total', 1);

        // Deactivate preserves historical projects
        $project = Project::factory()->create(['client_id' => $clientId, 'designer_id' => $admin->id]);
        $this->actingAs($admin, 'sanctum')
            ->postJson("/api/v1/clients/{$clientId}/deactivate")
            ->assertStatus(200)
            ->assertJsonPath('data.status', 'ARCHIVED');

        $this->assertDatabaseHas('projects', ['id' => $project->id, 'client_id' => $clientId]);
    }

    public function test_client_user_cannot_access_other_client_data(): void
    {
        $clientA = Client::factory()->create();
        $clientB = Client::factory()->create();
        $userA = User::factory()->create(['role' => 'CLIENT']);
        ClientUser::create(['client_id' => $clientA->id, 'user_id' => $userA->id, 'role' => 'OWNER']);

        $this->actingAs($userA, 'sanctum')
            ->getJson("/api/v1/clients/{$clientB->id}")
            ->assertStatus(403);

        $this->actingAs($userA, 'sanctum')
            ->getJson("/api/v1/clients/{$clientB->id}/approval-summary")
            ->assertStatus(403);
    }

    public function test_client_approval_summary_returns_accurate_counts(): void
    {
        $admin = User::factory()->create(['role' => 'ADMIN']);
        $client = Client::factory()->create();
        $project = Project::factory()->create(['client_id' => $client->id, 'designer_id' => $admin->id]);

        Design::create(['title' => 'D1', 'project_id' => $project->id, 'image_url' => 'https://example.com/1.png', 'status' => 'PENDING']);
        Design::create(['title' => 'D2', 'project_id' => $project->id, 'image_url' => 'https://example.com/2.png', 'status' => 'APPROVED']);

        $this->actingAs($admin, 'sanctum')
            ->getJson("/api/v1/clients/{$client->id}/approval-summary")
            ->assertStatus(200)
            ->assertJsonPath('data.pending', 1)
            ->assertJsonPath('data.approved', 1);
    }
}
