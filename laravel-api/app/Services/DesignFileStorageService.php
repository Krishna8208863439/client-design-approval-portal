<?php

namespace App\Services;

use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use InvalidArgumentException;
use RuntimeException;

class DesignFileStorageService
{
    public function storePrivate(UploadedFile $file, int $projectId, int $designId): array
    {
        $maxBytes = config('design_storage.max_file_size_bytes', 25 * 1024 * 1024);
        $size = $file->getSize();

        if ($size === false || $size <= 0 || $size > $maxBytes) {
            throw new InvalidArgumentException('File size exceeds the allowed limit.');
        }

        // Never trust client-provided MIME type; inspect actual file bytes
        $finfo = new \finfo(FILEINFO_MIME_TYPE);
        $detectedMime = $finfo->file($file->getRealPath());
        $allowed = config('design_storage.allowed_mimes', []);

        if (! $detectedMime || ! array_key_exists($detectedMime, $allowed)) {
            throw new InvalidArgumentException("Unsupported or spoofed file type: {$detectedMime}");
        }

        $this->scanForMalware($file);

        $ext = $allowed[$detectedMime];
        $safeFilename = Str::uuid()->toString() . '.' . $ext;
        $directory = trim(config('design_storage.root_prefix', 'private/designs'), '/') . "/{$projectId}/{$designId}";
        $disk = config('design_storage.disk', 'local');

        $storedPath = $file->storeAs($directory, $safeFilename, ['disk' => $disk]);
        if (! $storedPath) {
            throw new RuntimeException('Failed to store design file.');
        }

        $checksum = hash_file('sha256', $file->getRealPath());

        return [
            'original_name' => basename($file->getClientOriginalName()),
            'storage_disk'  => $disk,
            'storage_path'  => $storedPath,
            'mime_type'     => $detectedMime,
            'file_size'     => $size,
            'checksum'      => $checksum ?: null,
        ];
    }

    public function deleteStored(string $disk, string $path): void
    {
        if (Storage::disk($disk)->exists($path)) {
            Storage::disk($disk)->delete($path);
        }
    }

    protected function scanForMalware(UploadedFile $file): void
    {
        if (! config('design_storage.malware_scan_enabled', false)) {
            return;
        }
        // Integration point for ClamAV / external AV scanner
    }
}
