<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class RevisionResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id'         => $this->id,
            'file_url'   => $this->file_url,
            'file_type'  => $this->file_type,
            'version'    => $this->version,
            'note'       => $this->note,
            'created_at' => $this->created_at?->toISOString(),
        ];
    }
}
