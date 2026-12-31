<?php

namespace Tests\Feature;

use App\Models\Project;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ProjectTest extends TestCase
{
    use RefreshDatabase;

    private function actingAsDesigner(): array
    {
        $user  = User::factory()->create(['role' => 'DESIGNER']);
        $token = $user->createToken('test')->plainTextToken;
        return [$user, ['Authorization' => "Bearer {$token}"]];
    }

    public function test_designer_can_create_project(): void
    {
        [$user, $headers] = $this->actingAsDesigner();

        $this->withHeaders($headers)
             ->postJson('/api/projects', [
                 'name'        => 'Brand Redesign',
                 'description' => 'Full rebrand',
             ])
             ->assertStatus(201)
             ->assertJsonPath('name', 'Brand Redesign');
    }

    public function test_client_cannot_create_project(): void
    {
        $user  = User::factory()->create(['role' => 'CLIENT']);
        $token = $user->createToken('test')->plainTextToken;

        $this->withHeader('Authorization', "Bearer {$token}")
             ->postJson('/api/projects', ['name' => 'Sneaky Project'])
             ->assertStatus(403);
    }

    public function test_designer_can_list_own_projects(): void
    {
        [$user, $headers] = $this->actingAsDesigner();

        Project::factory()->create(['designer_id' => $user->id]);
        Project::factory()->create(); // another designer's project

        $response = $this->withHeaders($headers)->getJson('/api/projects');

        $response->assertOk();
        $this->assertCount(1, $response->json());
    }

    public function test_project_validation_requires_name(): void
    {
        [$user, $headers] = $this->actingAsDesigner();

        $this->withHeaders($headers)
             ->postJson('/api/projects', ['name' => ''])
             ->assertStatus(422)
             ->assertJsonValidationErrors(['name']);
    }
}
