<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Client;
use App\Models\Project;
use App\Models\ProjectMember;
use App\Models\User;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

class ProjectController extends Controller
{
    private function authorizeProjectAccess(Request $request, Project $project): void
    {
        $user = $request->user();
        if ($user->isAdmin() || $user->hasPermission('projects.view')) {
            if ($user->isAdmin() || $user->isDesigner() || $project->designer_id === $user->id) {
                return;
            }
        }

        $isMember = ProjectMember::where('project_id', $project->id)
            ->where('user_id', $user->id)
            ->exists();

        $isClientUser = $project->client_id && DB::table('client_users')
            ->where('client_id', $project->client_id)
            ->where('user_id', $user->id)
            ->exists();

        abort_if(! ($isMember || $isClientUser), 403, 'Forbidden: no access to this project.');
    }

    public function index(Request $request): JsonResponse
    {
        $user = $request->user();
        $query = Project::query()->with(['client:id,name', 'designer:id,name,email'])->withCount('designs');

        if (! $user->isAdmin()) {
            $query->where(function ($q) use ($user) {
                $q->where('designer_id', $user->id)
                  ->orWhereHas('client.users', fn ($cq) => $cq->where('users.id', $user->id))
                  ->orWhereIn('id', ProjectMember::where('user_id', $user->id)->select('project_id'));
            });
        }

        if ($clientId = $request->integer('client_id')) {
            $query->where('client_id', $clientId);
        }

        if ($status = $request->string('status')->trim()->toString()) {
            $query->where('status', strtoupper($status));
        }

        if ($priority = $request->string('priority')->trim()->toString()) {
            $query->where('priority', strtoupper($priority));
        }

        if ($search = $request->string('search')->trim()->toString()) {
            $query->where('name', 'like', "%{$search}%");
        }

        $perPage = min(max((int) $request->input('per_page', 15), 1), 100);

        return ApiResponse::success($query->latest()->paginate($perPage));
    }

    public function store(Request $request): JsonResponse
    {
        $user = $request->user();
        abort_if(! ($user->isAdmin() || $user->hasPermission('projects.create')), 403);

        $data = $request->validate([
            'name'        => ['required', 'string', 'min:2', 'max:255'],
            'description' => ['nullable', 'string'],
            'client_id'   => ['required', 'exists:clients,id'],
            'category'    => ['nullable', 'string', 'max:100'],
            'priority'    => ['sometimes', Rule::in(['LOW', 'MEDIUM', 'HIGH', 'URGENT'])],
            'status'      => ['sometimes', Rule::in(['ACTIVE', 'ARCHIVED', 'COMPLETED'])],
            'start_date'  => ['nullable', 'date'],
            'due_date'    => ['nullable', 'date', 'after_or_equal:start_date'],
        ]);

        if (! $user->isAdmin()) {
            $hasClient = Client::where('id', $data['client_id'])
                ->whereHas('users', fn ($q) => $q->where('users.id', $user->id))
                ->exists();
            abort_if(! $hasClient, 403, 'Forbidden: cannot create project for this client.');
        }

        $project = Project::create([
            ...$data,
            'designer_id' => $user->id,
        ]);

        return ApiResponse::success($project->load(['client:id,name', 'designer:id,name,email']), 'Project created', 201);
    }

    public function show(Request $request, Project $project): JsonResponse
    {
        $this->authorizeProjectAccess($request, $project);

        $project->load(['client:id,name', 'designer:id,name,email'])->loadCount('designs');

        return ApiResponse::success($project);
    }

    public function update(Request $request, Project $project): JsonResponse
    {
        $user = $request->user();
        abort_if(! ($user->isAdmin() || $project->designer_id === $user->id || $user->hasPermission('projects.update')), 403);

        $data = $request->validate([
            'name'        => ['sometimes', 'string', 'min:2', 'max:255'],
            'description' => ['sometimes', 'nullable', 'string'],
            'category'    => ['sometimes', 'nullable', 'string', 'max:100'],
            'priority'    => ['sometimes', Rule::in(['LOW', 'MEDIUM', 'HIGH', 'URGENT'])],
            'status'      => ['sometimes', Rule::in(['ACTIVE', 'ARCHIVED', 'COMPLETED'])],
            'start_date'  => ['sometimes', 'nullable', 'date'],
            'due_date'    => ['sometimes', 'nullable', 'date', 'after_or_equal:start_date'],
        ]);

        $project->update($data);

        return ApiResponse::success($project->fresh(['client:id,name', 'designer:id,name,email']), 'Project updated');
    }

    public function archive(Request $request, Project $project): JsonResponse
    {
        $user = $request->user();
        abort_if(! ($user->isAdmin() || $project->designer_id === $user->id), 403);

        $project->update(['status' => 'ARCHIVED']);

        return ApiResponse::success($project->fresh(), 'Project archived');
    }

    public function assignMember(Request $request, Project $project): JsonResponse
    {
        $user = $request->user();
        abort_if(! ($user->isAdmin() || $project->designer_id === $user->id), 403);

        $data = $request->validate([
            'user_id' => ['required', 'exists:users,id'],
            'role'    => ['required', Rule::in(['LEAD', 'DESIGNER', 'REVIEWER', 'CLIENT'])],
        ]);

        $target = User::findOrFail($data['user_id']);
        if (in_array($data['role'], ['LEAD', 'DESIGNER'], true) && $target->role === 'CLIENT') {
            return ApiResponse::error('Client users cannot be assigned as designer or lead.', 422);
        }

        $exists = ProjectMember::where('project_id', $project->id)
            ->where('user_id', $target->id)
            ->exists();

        if ($exists) {
            return ApiResponse::error('User is already assigned to this project.', 422);
        }

        $member = ProjectMember::create([
            'project_id' => $project->id,
            'user_id'    => $target->id,
            'role'       => $data['role'],
        ]);

        return ApiResponse::success($member->load('user:id,name,email'), 'Member assigned', 201);
    }

    public function removeMember(Request $request, Project $project, User $user): JsonResponse
    {
        $caller = $request->user();
        abort_if(! ($caller->isAdmin() || $project->designer_id === $caller->id), 403);

        ProjectMember::where('project_id', $project->id)->where('user_id', $user->id)->delete();

        return ApiResponse::success(null, 'Member removed');
    }

    public function files(Request $request, Project $project): JsonResponse
    {
        $this->authorizeProjectAccess($request, $project);

        $files = DB::table('project_files')
            ->where('project_id', $project->id)
            ->orderByDesc('created_at')
            ->get();

        return ApiResponse::success($files);
    }

    public function storeFile(Request $request, Project $project): JsonResponse
    {
        $this->authorizeProjectAccess($request, $project);

        $data = $request->validate([
            'original_name' => ['required', 'string', 'max:255'],
            'storage_path'  => ['required', 'string', 'max:500'],
            'mime_type'     => ['required', 'string', 'max:120'],
            'file_size'     => ['required', 'integer', 'min:1'],
        ]);

        $id = DB::table('project_files')->insertGetId([
            'project_id'    => $project->id,
            'uploaded_by'   => $request->user()->id,
            'original_name' => $data['original_name'],
            'storage_disk'  => 'local',
            'storage_path'  => $data['storage_path'],
            'mime_type'     => $data['mime_type'],
            'file_size'     => $data['file_size'],
            'created_at'    => now(),
            'updated_at'    => now(),
        ]);

        return ApiResponse::success(DB::table('project_files')->find($id), 'File metadata saved', 201);
    }

    public function progressSummary(Request $request, Project $project): JsonResponse
    {
        $this->authorizeProjectAccess($request, $project);

        $counts = DB::table('designs')
            ->where('project_id', $project->id)
            ->selectRaw('status, COUNT(*) as total')
            ->groupBy('status')
            ->pluck('total', 'status');

        return ApiResponse::success([
            'project_id'         => $project->id,
            'total_designs'      => (int) $counts->sum(),
            'pending'            => (int) ($counts['PENDING'] ?? 0),
            'approved'           => (int) ($counts['APPROVED'] ?? 0),
            'rejected'           => (int) ($counts['REJECTED'] ?? 0),
            'revision_requested' => (int) ($counts['REVISION_REQUESTED'] ?? 0),
        ]);
    }
}
