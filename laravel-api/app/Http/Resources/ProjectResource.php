<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class ProjectResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id'          => $this->id,
            'name'        => $this->name,
            'description' => $this->description,
            'status'      => $this->status,
            'designer'    => new UserResource($this->whenLoaded('designer')),
            'clients'     => UserResource::collection($this->whenLoaded('clients')),
            'designs'     => DesignResource::collection($this->whenLoaded('designs')),
            'designs_count' => $this->whenLoaded('designs', fn() => $this->designs->count()),
            'created_at'  => $this->created_at?->toISOString(),
            'updated_at'  => $this->updated_at?->toISOString(),
        ];
    }
}
