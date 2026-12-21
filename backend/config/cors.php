<?php

return [
    'paths' => ['api/*', 'sanctum/csrf-cookie'],

    'allowed_methods' => ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],

    'allowed_origins' => array_values(array_filter(array_unique([
        env('FRONTEND_URL'),
        // The dev server is only allowed when the API runs locally.
        ...(env('APP_ENV', 'production') === 'production' ? [] : ['http://localhost:5173', 'http://localhost:5174']),
        'https://clienthub-frontend-gules.vercel.app',
        'https://klient-ten.vercel.app',
    ]))),

    'allowed_origins_patterns' => [],

    'allowed_headers' => ['Accept', 'Authorization', 'Content-Type', 'X-Requested-With'],

    // Lets the browser read the file name of downloads.
    'exposed_headers' => ['Content-Disposition'],

    'max_age' => 0,

    'supports_credentials' => false,
];
