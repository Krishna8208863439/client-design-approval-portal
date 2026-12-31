<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreDesignRequest;
use App\Http\Requests\UpdateDesignStatusRequest;
use App\Http\Resources\DesignResource;
use App\Models\Design;
use App\Models\Project;
use App\Notifications\DesignStatusChanged;
use App\Notifications\NewDesignUploaded;
use App\Services\CloudinaryService;
use App\Services\NotificationService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class DesignController extends Controller
{
    public function __construct(
        private CloudinaryService  $cloudinary,
        private NotificationService $notifications,
    ) {}

    public function store(StoreDesignRequest $request): JsonResponse
    {
        $this->authorize('create', Design::class);

        $project = Project::findOrFail($request->project_id);

        // Verify the designer owns this project
        if (! $project->isDesigner($request->user())) {
            abort(403, 'You are not the designer of this project.');
        }

        $uploaded = $this->cloudinary->upload(
            $request->file('file'),
            config('cloudinary.upload_folder') . '/projects/' . $project->id
        );

        $design = Design::create([
            'title'       => $request->title,
            'description' => $request->description,
            'file_url'    => $uploaded['url'],
            'file_type'   => $uploaded['file_type'],
            'public_id'   => $uploaded['public_id'],
            'version'     => 1,
            'status'      => 'PENDING',
            'project_id'  => $project->id,
        ]);

        // Notify all assigned clients
        $baseUrl = config('app.url');
        foreach ($project->clients as $client) {
            $this->notifications->send(
                $client,
                'New Design Available',
                "{$design->title} has been uploaded to {$project->name}",
                'DESIGN_UPLOADED',
                "/designs/{$design->id}"
            );

            $client->notify(new NewDesignUploaded($design, $project, $baseUrl));
        }

        return response()->json(new DesignResource($design->load(['project', 'comments', 'revisions'])), 201);
    }

    public function show(Request $request, Design $design): JsonResponse
    {
        $this->authorize('view', $design);

        $design->load(['project.designer', 'project.clients', 'comments.author', 'revisions']);

        return response()->json(new DesignResource($design));
    }

    public function destroy(Request $request, Design $design): JsonResponse
    {
        $this->authorize('delete', $design);

        if ($design->public_id) {
            $this->cloudinary->delete($design->public_id);
        }

        $design->delete();

        return response()->json(['message' => 'Design deleted']);
    }

    public function updateStatus(UpdateDesignStatusRequest $request, Design $design): JsonResponse
    {
        $this->authorize('updateStatus', $design);

        $design->update(['status' => $request->status]);

        $labels = [
            'APPROVED'           => 'approved',
            'REJECTED'           => 'rejected',
            'REVISION_REQUESTED' => 'marked as revision requested',
        ];

        $designer = $design->project->designer;

        $this->notifications->send(
            $designer,
            'Design ' . ($labels[$request->status] ?? $request->status),
            "{$design->title} has been {$labels[$request->status]} by a client",
            $request->status === 'APPROVED' ? 'DESIGN_APPROVED'
                : ($request->status === 'REJECTED' ? 'DESIGN_REJECTED' : 'REVISION_REQUESTED'),
            "/designs/{$design->id}"
        );

        $designer->notify(new DesignStatusChanged($design, $request->status, config('app.url')));

        return response()->json(new DesignResource($design->fresh()));
    }
}
