<?php

return [

    'mailgun' => [
        'domain'   => env('MAILGUN_DOMAIN'),
        'secret'   => env('MAILGUN_SECRET'),
        'endpoint' => env('MAILGUN_ENDPOINT', 'api.mailgun.net'),
        'scheme'   => 'https',
    ],

    'resend' => [
        'key' => env('RESEND_API_KEY', ''),
    ],

    'node' => [
        'notify_url'      => env('NODE_NOTIFY_URL', 'http://localhost:3001/internal/notify'),
        'internal_secret' => env('INTERNAL_SECRET', ''),
    ],

];
