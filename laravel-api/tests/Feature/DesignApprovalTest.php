<?php

namespace Tests\Feature;

use App\Models\Design;
use App\Models\Project;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class DesignApprovalTest extends TestCase
{
    use RefreshDatabase;

    private function setup(): array
    {
        $designer = User::factory()->create(['role' => 'DESIGNER']);
        $client   = User::factory()->create(['role' => 'CLIENT']);
        $project  = Project::factory()->create(['designer_id' => $designer->id]);
        $project->clients()->attach($client->id);

        $design = Design::factory()->create([
            'project_id' => $project->id,
            'status'     => 'PENDING',
            'version'    => 1,
        ]);

        return [$designer, $client, $project, $design];
    }

    public function test_client_can_approve_design(): void
    {
        [, $client, , $design] = $this->setup();
        $token = $client->createToken('test')->plainTextToken;

        $this->withHeader('Authorization', "Bearer {$token}")
             ->patchJson("/api/designs/{$design->id}/status", ['status' => 'APPROVED'])
             ->assertOk()
             ->assertJsonPath('status', 'APPROVED');
    }

    public function test_client_can_request_revision(): void
    {
        [, $client, , $design] = $this->setup();
        $token = $client->createToken('test')->plainTextToken;

        $this->withHeader('Authorization', "Bearer {$token}")
             ->patchJson("/api/designs/{$design->id}/status", ['status' => 'REVISION_REQUESTED'])
             ->assertOk()
             ->assertJsonPath('status', 'REVISION_REQUESTED');
    }

    public function test_designer_cannot_approve_own_design(): void
    {
        [$designer, , , $design] = $this->setup();
        $token = $designer->createToken('test')->plainTextToken;

        $this->withHeader('Authorization', "Bearer {$token}")
             ->patchJson("/api/designs/{$design->id}/status", ['status' => 'APPROVED'])
             ->assertStatus(403);
    }

    public function test_invalid_status_is_rejected(): void
    {
        [, $client, , $design] = $this->setup();
        $token = $client->createToken('test')->plainTextToken;

        $this->withHeader('Authorization', "Bearer {$token}")
             ->patchJson("/api/designs/{$design->id}/status", ['status' => 'NONSENSE'])
             ->assertStatus(422);
    }
}
