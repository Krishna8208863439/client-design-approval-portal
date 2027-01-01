<?php

namespace Tests\Feature;

use App\Models\Client;
use App\Models\DesignVersion;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Schema;
use LogicException;
use Tests\TestCase;

class HealthAndSchemaTest extends TestCase
{
    use RefreshDatabase;

    public function test_health_endpoint_returns_consistent_json_format(): void
    {
        $response = $this->getJson('/api/v1/health');

        $response->assertStatus(200)
            ->assertJsonStructure([
                'success',
                'message',
                'data' => ['status', 'version', 'database', 'timestamp'],
            ])
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.version', 'v1');
    }

    public function test_core_tables_exist_after_migration(): void
    {
        $tables = [
            'users', 'roles', 'permissions', 'role_permissions', 'user_roles',
            'clients', 'client_users', 'projects', 'project_members',
            'design_categories', 'designs', 'design_versions', 'design_files',
            'comments', 'annotations', 'approval_requests', 'approval_history',
            'portal_notifications', 'activity_logs', 'system_settings',
        ];

        foreach ($tables as $table) {
            $this->assertTrue(Schema::hasTable($table), "Expected table [{$table}] to exist.");
        }
    }

    public function test_locked_design_version_is_immutable(): void
    {
        $this->expectException(LogicException::class);

        $version = new DesignVersion([
            'design_id'      => 1,
            'version_number' => 1,
            'created_by'     => 1,
            'is_locked'      => true,
        ]);
        $version->setRawAttributes(['id' => 1, 'is_locked' => true], true);
        $version->label = 'Tampered';
        $version->save();
    }
}
