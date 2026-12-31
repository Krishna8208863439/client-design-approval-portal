<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\CommentResource;
use App\Models\Comment;
use App\Models\Design;
use App\Notifications\NewComment;
use App\Services\NotificationService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class CommentController extends Controller
{
    public function __construct(private NotificationService $notifications) {}

    public function store(Request $request, Design $design): JsonResponse
    {
        $this->authorize('comment', $design);

        $request->validate(['content' => 'required|string|max:2000']);

        $comment = Comment::create([
            'content'   => $request->content,
            'design_id' => $design->id,
            'author_id' => $request->user()->id,
        ]);

        $commenter = $request->user();
        $project   = $design->project->load('designer', 'clients');
        $baseUrl   = config('app.url');

        $isClient = $project->clients->contains($commenter);

        // Client/Admin commented → notify designer
        if ($isClient || $commenter->isAdmin()) {
            $this->notifications->send(
                $project->designer,
                'New comment',
                "{$commenter->name} commented on {$design->title}",
                'COMMENT_ADDED',
                "/designs/{$design->id}"
            );
            $project->designer->notify(new NewComment($design, $commenter, $request->content, $baseUrl));
        }

        // Designer commented → notify all clients
        if ($project->designer_id === $commenter->id) {
            foreach ($project->clients as $client) {
                $this->notifications->send(
                    $client,
                    'New comment from designer',
                    "{$commenter->name} commented on {$design->title}",
                    'COMMENT_ADDED',
                    "/designs/{$design->id}"
                );
                $client->notify(new NewComment($design, $commenter, $request->content, $baseUrl));
            }
        }

        return response()->json(new CommentResource($comment->load('author')), 201);
    }
}
