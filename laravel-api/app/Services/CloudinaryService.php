<?php

namespace App\Services;

use CloudinaryLabs\CloudinaryLaravel\Facades\Cloudinary;
use Illuminate\Http\UploadedFile;

class CloudinaryService
{
    public function upload(UploadedFile $file, string $folder = 'design-portal'): array
    {
        $resourceType = str_starts_with($file->getMimeType(), 'image/') ? 'image' : 'raw';

        $result = Cloudinary::uploadFile($file->getRealPath(), [
            'folder'        => $folder,
            'resource_type' => $resourceType,
        ]);

        return [
            'url'       => $result->getSecurePath(),
            'public_id' => $result->getPublicId(),
            'file_type' => $file->getMimeType(),
        ];
    }

    public function delete(string $publicId): void
    {
        Cloudinary::destroy($publicId);
    }
}
