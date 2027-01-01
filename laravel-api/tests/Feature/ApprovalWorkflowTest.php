<?php

namespace Tests\Feature;

use App\Domain\DesignStateMachine;
use App\Models\Design;
use App\Models\DesignVersion;
use App\Models\Project;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ApprovalWorkflowTest extends TestCase
{
    use RefreshDatabase;

    public function test_valid_and_invalid_state_transitions(): void
    {
        $designer = User::factory()->create(['role' => 'DESIGNER']);
        $client = User::factory()->create(['role' => 'CLIENT']);
        $project = Project::factory()->create(['designer_id' => $designer->id]);

        $design = Design::create([
            'title'      => 'Landing Page',
            'project_id' => $project->id,
            'image_url'  => 'private',
            'status'     => DesignStateMachine::DRAFT,
        ]);

        $v1 = DesignVersion::create([
            'design_id'      => $design->id,
            'version_number' => 1,
            'created_by'     => $designer->id,
            'is_locked'      => true,
        ]);

        // Client cannot approve a DRAFT design directly
        $this->actingAs($client, 'sanctum')
            ->postJson("/api/v1/designs/{$design->id}/approve")
            ->assertStatus(422);

        // Designer submits for client approval
        $this->actingAs($designer, 'sanctum')
            ->postJson("/api/v1/designs/{$design->id}/submit-client")
            ->assertStatus(200)
            ->assertJsonPath('data.status', DesignStateMachine::PENDING_CLIENT_APPROVAL);

        // Client approves exact version v1
        $this->actingAs($client, 'sanctum')
            ->postJson("/api/v1/designs/{$design->id}/approve", [
                'design_version_id' => $v1->id,
                'comment'           => 'Looks great!',
            ])
            ->assertStatus(200)
            ->assertJsonPath('data.status', DesignStateMachine::APPROVED);

        // Repeat approval on already APPROVED design is rejected
        $this->actingAs($client, 'sanctum')
            ->postJson("/api/v1/designs/{$design->id}/approve")
            ->assertStatus(422);
    }

    public function test_request_changes_requires_comment(): void
    {
        $client = User::factory()->create(['role' => 'CLIENT']);
        $project = Project::factory()->create();
        $design = Design::create([
            'title'      => 'Card UI',
            'project_id' => $project->id,
            'image_url'  => 'private',
            'status'     => DesignStateMachine::PENDING_CLIENT_APPROVAL,
        ]);

        $this->actingAs($client, 'sanctum')
            ->postJson("/api/v1/designs/{$design->id}/request-changes", [])
            ->assertStatus(422);
    }
}
