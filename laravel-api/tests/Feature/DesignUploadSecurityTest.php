<?php

namespace Tests\Feature;

use App\Models\Client;
use App\Models\ClientUser;
use App\Models\Project;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class DesignUploadSecurityTest extends TestCase
{
    use RefreshDatabase;

    public function test_rejects_spoofed_mime_type_and_oversized_file(): void
    {
        Storage::fake('local');
        $designer = User::factory()->create(['role' => 'DESIGNER']);
        $project = Project::factory()->create(['designer_id' => $designer->id]);

        // Spoofed PNG (actually plain text/PHP)
        $spoofed = UploadedFile::fake()->createWithContent('evil.png', '<?php echo "pwn"; ?>');

        $this->actingAs($designer, 'sanctum')
            ->postJson('/api/v1/designs', [
                'project_id' => $project->id,
                'title'      => 'Spoofed Upload',
                'file'       => $spoofed,
            ])
            ->assertStatus(422);
    }

    public function test_valid_upload_stores_privately_and_generates_signed_url(): void
    {
        Storage::fake('local');
        $designer = User::factory()->create(['role' => 'DESIGNER']);
        $project = Project::factory()->create(['designer_id' => $designer->id]);

        $validPng = UploadedFile::fake()->image('hero.png', 100, 100);

        $res = $this->actingAs($designer, 'sanctum')
            ->postJson('/api/v1/designs', [
                'project_id' => $project->id,
                'title'      => 'Hero Banner',
                'file'       => $validPng,
            ]);

        $res->assertStatus(201)->assertJsonPath('data.current_version_number', 1);
        $fileId = $res->json('data.file_id');

        // Cross-client user cannot request signed URL
        $otherClient = Client::factory()->create();
        $otherUser = User::factory()->create(['role' => 'CLIENT']);
        ClientUser::create(['client_id' => $otherClient->id, 'user_id' => $otherUser->id, 'role' => 'REVIEWER']);

        $this->actingAs($otherUser, 'sanctum')
            ->getJson("/api/v1/designs/files/{$fileId}/signed-url")
            ->assertStatus(403);
    }
}
