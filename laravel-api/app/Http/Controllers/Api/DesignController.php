<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Design;
use App\Models\DesignFile;
use App\Models\DesignVersion;
use App\Models\Project;
use App\Models\ProjectMember;
use App\Services\DesignFileStorageService;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\URL;
use Illuminate\Support\Str;
use InvalidArgumentException;
use Symfony\Component\HttpFoundation\StreamedResponse;
use Throwable;

class DesignController extends Controller
{
    public function __construct(private readonly DesignFileStorageService $storage) {}

    private function authorizeProjectAccess(Request $request, Project $project): void
    {
        $user = $request->user();
        if ($user->isAdmin() || $project->designer_id === $user->id) {
            return;
        }

        $isMember = ProjectMember::where('project_id', $project->id)->where('user_id', $user->id)->exists();
        $isClient = $project->client_id && DB::table('client_users')
            ->where('client_id', $project->client_id)
            ->where('user_id', $user->id)
            ->exists();

        abort_if(! ($isMember || $isClient), 403, 'Forbidden: no access to this project.');
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'project_id'  => ['required', 'exists:projects,id'],
            'title'       => ['required', 'string', 'min:2', 'max:255'],
            'description' => ['nullable', 'string'],
            'category_id' => ['nullable', 'exists:design_categories,id'],
            'file'        => ['required', 'file'],
        ]);

        $project = Project::findOrFail($data['project_id']);
        $this->authorizeProjectAccess($request, $project);

        $stored = null;

        try {
            $result = DB::transaction(function () use ($request, $data, $project, &$stored) {
                $design = Design::create([
                    'design_code'            => 'DSN-' . strtoupper(Str::random(8)),
                    'title'                  => $data['title'],
                    'description'            => $data['description'] ?? null,
                    'project_id'             => $project->id,
                    'category_id'            => $data['category_id'] ?? null,
                    'image_url'              => 'private',
                    'status'                 => 'PENDING',
                    'current_version_number' => 1,
                ]);

                $stored = $this->storage->storePrivate($request->file('file'), $project->id, $design->id);

                $version = DesignVersion::create([
                    'design_id'      => $design->id,
                    'version_number' => 1,
                    'label'          => 'v1',
                    'created_by'     => $request->user()->id,
                    'is_locked'      => true,
                ]);

                $fileRecord = DesignFile::create([
                    'design_version_id' => $version->id,
                    'original_name'     => $stored['original_name'],
                    'storage_disk'      => $stored['storage_disk'],
                    'storage_path'      => $stored['storage_path'],
                    'url'               => '',
                    'mime_type'         => $stored['mime_type'],
                    'file_size'         => $stored['file_size'],
                    'checksum'          => $stored['checksum'],
                    'is_primary'        => true,
                ]);

                return ['design' => $design, 'version' => $version, 'file' => $fileRecord];
            });

            return ApiResponse::success([
                'id'                     => $result['design']->id,
                'design_code'            => $result['design']->design_code,
                'current_version_number' => 1,
                'file_id'                => $result['file']->id,
            ], 'Design uploaded', 201);
        } catch (InvalidArgumentException $e) {
            return ApiResponse::error($e->getMessage(), 422);
        } catch (Throwable $e) {
            if ($stored) {
                $this->storage->deleteStored($stored['storage_disk'], $stored['storage_path']);
            }
            return ApiResponse::error('Failed to upload design.', 500);
        }
    }

    public function bulkStore(Request $request): JsonResponse
    {
        $data = $request->validate([
            'project_id' => ['required', 'exists:projects,id'],
            'files'      => ['required', 'array', 'min:1', 'max:20'],
            'files.*'    => ['required', 'file'],
        ]);

        $project = Project::findOrFail($data['project_id']);
        $this->authorizeProjectAccess($request, $project);

        $uploaded = [];
        $failed = [];

        foreach ($request->file('files', []) as $index => $file) {
            $stored = null;
            try {
                $design = DB::transaction(function () use ($request, $project, $file, &$stored) {
                    $design = Design::create([
                        'design_code'            => 'DSN-' . strtoupper(Str::random(8)),
                        'title'                  => pathinfo($file->getClientOriginalName(), PATHINFO_FILENAME) ?: 'Untitled Design',
                        'project_id'             => $project->id,
                        'image_url'              => 'private',
                        'status'                 => 'PENDING',
                        'current_version_number' => 1,
                    ]);

                    $stored = $this->storage->storePrivate($file, $project->id, $design->id);

                    $version = DesignVersion::create([
                        'design_id'      => $design->id,
                        'version_number' => 1,
                        'label'          => 'v1',
                        'created_by'     => $request->user()->id,
                        'is_locked'      => true,
                    ]);

                    DesignFile::create([
                        'design_version_id' => $version->id,
                        'original_name'     => $stored['original_name'],
                        'storage_disk'      => $stored['storage_disk'],
                        'storage_path'      => $stored['storage_path'],
                        'url'               => '',
                        'mime_type'         => $stored['mime_type'],
                        'file_size'         => $stored['file_size'],
                        'checksum'          => $stored['checksum'],
                        'is_primary'        => true,
                    ]);

                    return $design;
                });

                $uploaded[] = [
                    'index'       => $index,
                    'design_id'   => $design->id,
                    'design_code' => $design->design_code,
                    'version'     => 1,
                ];
            } catch (Throwable $e) {
                if ($stored) {
                    $this->storage->deleteStored($stored['storage_disk'], $stored['storage_path']);
                }
                $failed[] = [
                    'index' => $index,
                    'name'  => $file->getClientOriginalName(),
                    'error' => $e->getMessage(),
                ];
            }
        }

        return ApiResponse::success([
            'uploaded' => $uploaded,
            'failed'   => $failed,
        ], count($failed) > 0 ? 'Bulk upload completed with partial failures' : 'Bulk upload completed', 201);
    }

    public function show(Request $request, Design $design): JsonResponse
    {
        $this->authorizeProjectAccess($request, $design->project);

        return ApiResponse::success($design->load('project:id,name'));
    }

    public function signedDownloadUrl(Request $request, DesignFile $file): JsonResponse
    {
        $design = $file->version->design;
        $this->authorizeProjectAccess($request, $design->project);

        $ttl = now()->addMinutes(config('design_storage.signed_url_ttl_minutes', 15));
        $url = URL::temporarySignedRoute('designs.files.download', $ttl, ['file' => $file->id]);

        return ApiResponse::success(['url' => $url, 'expires_at' => $ttl->toIso8601String()]);
    }

    public function download(Request $request, DesignFile $file): StreamedResponse
    {
        abort_if(! $request->hasValidSignature(), 403, 'Invalid or expired download signature.');

        $disk = Storage::disk($file->storage_disk);
        abort_if(! $disk->exists($file->storage_path), 404, 'File not found.');

        return $disk->download($file->storage_path, $file->original_name, [
            'Content-Type' => $file->mime_type,
        ]);
    }
}
