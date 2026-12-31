<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\CreateProjectRequest;
use App\Http\Requests\UpdateProjectRequest;
use App\Http\Resources\ProjectResource;
use App\Models\Project;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ProjectController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $user = $request->user();

        $projects = match ($user->role) {
            'ADMIN'    => Project::with(['designer', 'clients', 'designs'])->latest()->get(),
            'DESIGNER' => Project::with(['designer', 'clients', 'designs'])
                                 ->where('designer_id', $user->id)->latest()->get(),
            default    => $user->clientProjects()->with(['designer', 'clients', 'designs'])->latest()->get(),
        };

        return response()->json(ProjectResource::collection($projects));
    }

    public function store(CreateProjectRequest $request): JsonResponse
    {
        $this->authorize('create', Project::class);

        $project = Project::create([
            'name'        => $request->name,
            'description' => $request->description,
            'designer_id' => $request->user()->id,
            'status'      => 'ACTIVE',
        ]);

        if ($request->filled('client_emails')) {
            $clientIds = User::whereIn('email', $request->client_emails)->pluck('id');
            $project->clients()->sync($clientIds);
        }

        $project->load(['designer', 'clients', 'designs']);

        return response()->json(new ProjectResource($project), 201);
    }

    public function show(Request $request, Project $project): JsonResponse
    {
        $this->authorize('view', $project);

        $project->load(['designer', 'clients', 'designs.comments']);

        return response()->json(new ProjectResource($project));
    }

    public function update(UpdateProjectRequest $request, Project $project): JsonResponse
    {
        $this->authorize('update', $project);

        $project->update($request->validated());

        return response()->json(new ProjectResource($project->fresh(['designer', 'clients'])));
    }

    public function destroy(Request $request, Project $project): JsonResponse
    {
        $this->authorize('delete', $project);

        $project->delete();

        return response()->json(['message' => 'Project deleted']);
    }

    public function addClient(Request $request, Project $project): JsonResponse
    {
        $this->authorize('manageClients', $project);

        $request->validate(['email' => 'required|email|exists:users,email']);

        $user = User::where('email', $request->email)->firstOrFail();
        $project->clients()->syncWithoutDetaching([$user->id]);

        return response()->json(['message' => 'Client added', 'user' => [
            'id'    => $user->id,
            'name'  => $user->name,
            'email' => $user->email,
        ]]);
    }

    public function removeClient(Request $request, Project $project, User $user): JsonResponse
    {
        $this->authorize('manageClients', $project);

        $project->clients()->detach($user->id);

        return response()->json(['message' => 'Client removed']);
    }
}
