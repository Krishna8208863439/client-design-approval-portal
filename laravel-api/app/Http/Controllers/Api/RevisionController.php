<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\DesignResource;
use App\Models\Design;
use App\Models\DesignRevision;
use App\Services\CloudinaryService;
use App\Services\NotificationService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class RevisionController extends Controller
{
    public function __construct(
        private CloudinaryService   $cloudinary,
        private NotificationService $notifications,
    ) {}

    public function store(Request $request, Design $design): JsonResponse
    {
        $this->authorize('uploadRevision', $design);

        $request->validate([
            'file' => 'required|file|mimes:jpg,jpeg,png,gif,webp,pdf|max:20480',
            'note' => 'nullable|string|max:500',
        ]);

        $project  = $design->project->load('clients');
        $uploaded = $this->cloudinary->upload(
            $request->file('file'),
            config('cloudinary.upload_folder') . '/projects/' . $design->project_id . '/revisions'
        );

        // Archive current version
        DesignRevision::create([
            'design_id'  => $design->id,
            'file_url'   => $design->file_url,
            'file_type'  => $design->file_type,
            'public_id'  => $design->public_id,
            'version'    => $design->version,
            'note'       => $request->note,
            'created_at' => now(),
        ]);

        $newVersion = $design->version + 1;

        $design->update([
            'file_url'  => $uploaded['url'],
            'file_type' => $uploaded['file_type'],
            'public_id' => $uploaded['public_id'],
            'version'   => $newVersion,
            'status'    => 'PENDING',
        ]);

        // Notify clients
        foreach ($project->clients as $client) {
            $this->notifications->send(
                $client,
                'Design Revised',
                "{$design->title} has been updated to version {$newVersion}",
                'DESIGN_UPLOADED',
                "/designs/{$design->id}"
            );
        }

        return response()->json(new DesignResource($design->fresh(['project', 'comments', 'revisions'])));
    }
}
