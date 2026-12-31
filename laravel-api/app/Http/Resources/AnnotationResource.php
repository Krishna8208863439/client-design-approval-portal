<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class AnnotationResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id'         => $this->id,
            'x'          => $this->x,
            'y'          => $this->y,
            'width'      => $this->width,
            'height'     => $this->height,
            'content'    => $this->content,
            'resolved'   => $this->resolved,
            'author'     => new UserResource($this->whenLoaded('author')),
            'created_at' => $this->created_at?->toISOString(),
        ];
    }
}
