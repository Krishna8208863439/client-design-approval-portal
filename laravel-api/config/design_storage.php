<?php

return [
    'disk' => env('DESIGN_STORAGE_DISK', 'local'),

    'root_prefix' => 'private/designs',

    'max_file_size_bytes' => (int) env('DESIGN_MAX_FILE_SIZE_BYTES', 25 * 1024 * 1024), // 25 MB

    'allowed_mimes' => [
        'image/png'       => 'png',
        'image/jpeg'      => 'jpg',
        'image/webp'      => 'webp',
        'application/pdf' => 'pdf',
    ],

    'signed_url_ttl_minutes' => (int) env('DESIGN_SIGNED_URL_TTL', 15),

    // Optional executable/webhook scanner hook
    'malware_scan_enabled' => (bool) env('DESIGN_MALWARE_SCAN', false),
];
