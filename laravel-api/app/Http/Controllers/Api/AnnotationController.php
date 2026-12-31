<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\AnnotationResource;
use App\Models\Annotation;
use App\Models\Design;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AnnotationController extends Controller
{
    public function index(Request $request, Design $design): JsonResponse
    {
        $this->authorize('view', $design);

        return response()->json(
            AnnotationResource::collection($design->annotations()->with('author')->get())
        );
    }

    public function store(Request $request, Design $design): JsonResponse
    {
        $this->authorize('comment', $design);

        $data = $request->validate([
            'x'       => 'required|numeric|min:0|max:1',
            'y'       => 'required|numeric|min:0|max:1',
            'width'   => 'nullable|numeric|min:0|max:1',
            'height'  => 'nullable|numeric|min:0|max:1',
            'content' => 'required|string|max:2000',
        ]);

        $annotation = $design->annotations()->create([
            ...$data,
            'author_id' => $request->user()->id,
            'width'     => $data['width'] ?? 0,
            'height'    => $data['height'] ?? 0,
        ]);

        return response()->json(new AnnotationResource($annotation->load('author')), 201);
    }

    public function update(Request $request, Design $design, Annotation $annotation): JsonResponse
    {
        $this->authorize('comment', $design);
        abort_if($annotation->author_id !== $request->user()->id && !$request->user()->isAdmin(), 403);

        $data = $request->validate([
            'content'  => 'sometimes|string|max:2000',
            'resolved' => 'sometimes|boolean',
        ]);

        $annotation->update($data);

        return response()->json(new AnnotationResource($annotation->load('author')));
    }

    public function destroy(Request $request, Design $design, Annotation $annotation): JsonResponse
    {
        $this->authorize('comment', $design);
        abort_if($annotation->author_id !== $request->user()->id && !$request->user()->isAdmin(), 403);

        $annotation->delete();

        return response()->json(['message' => 'Annotation deleted']);
    }
}
