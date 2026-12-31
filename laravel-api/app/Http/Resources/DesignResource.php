<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class DesignResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id'          => $this->id,
            'title'       => $this->title,
            'description' => $this->description,
            'file_url'    => $this->file_url,
            'file_type'   => $this->file_type,
            'public_id'   => $this->public_id,
            'version'     => $this->version,
            'status'      => $this->status,
            'project_id'  => $this->project_id,
            'project'     => new ProjectResource($this->whenLoaded('project')),
            'comments'    => CommentResource::collection($this->whenLoaded('comments')),
            'revisions'   => RevisionResource::collection($this->whenLoaded('revisions')),
            'created_at'  => $this->created_at?->toISOString(),
            'updated_at'  => $this->updated_at?->toISOString(),
        ];
    }
}
