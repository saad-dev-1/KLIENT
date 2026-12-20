<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Default Filesystem Disk
    |--------------------------------------------------------------------------
    |
    | Here you may specify the default filesystem disk that should be used
    | by the framework. The "local" disk, as well as a variety of cloud
    | based disks are available to your application for file storage.
    |
    */

    'default' => env('FILESYSTEM_DISK', 'local'),

    /*
    | Disk for project attachments. Use "s3" in production: the local disk
    | on hosts such as Railway is wiped on every deploy.
    */

    'attachments_disk' => env('ATTACHMENTS_DISK', 'local'),

    /*
    |--------------------------------------------------------------------------
    | Filesystem Disks
    |--------------------------------------------------------------------------
    |
    | Below you may configure as many filesystem disks as necessary, and you
    | may even configure multiple disks for the same driver. Examples for
    | most supported storage drivers are configured here for reference.
    |
    | Supported drivers: "local", "ftp", "sftp", "s3"
    |
    */

    'disks' => [

        'local' => [
            'driver' => 'local',
            'root' => storage_path('app/private'),
            'serve' => true,
            'throw' => false,
            'report' => false,
        ],

        'public' => [
            'driver' => 'local',
            'root' => storage_path('app/public'),
            'url' => env('APP_URL').'/storage',
            'visibility' => 'public',
            'throw' => false,
            'report' => false,
        ],

        // Cloudflare R2 (S3-compatible). Its own R2_* names, so it never
        // clashes with AWS_* variables that hosting integrations add.
        'r2' => [
            'driver' => 's3',
            // trim(): a pasted value with a stray space breaks every signature.
            'key' => trim((string) env('R2_ACCESS_KEY_ID')),
            'secret' => trim((string) env('R2_SECRET_ACCESS_KEY')),
            'region' => 'auto',
            'bucket' => trim((string) env('R2_BUCKET')),
            'endpoint' => rtrim(trim((string) env('R2_ENDPOINT')), '/'),
            'use_path_style_endpoint' => true,
            // Only send checksums when an operation needs them; R2 does not
            // accept every checksum header newer AWS SDKs add by default.
            'request_checksum_calculation' => 'when_required',
            'response_checksum_validation' => 'when_required',
            // Fail loudly: a silent false here once saved rows for files that
            // never reached the bucket.
            'throw' => true,
            'report' => true,
        ],

        's3' => [
            'driver' => 's3',
            'key' => env('AWS_ACCESS_KEY_ID'),
            'secret' => env('AWS_SECRET_ACCESS_KEY'),
            'region' => env('AWS_DEFAULT_REGION'),
            'bucket' => env('AWS_BUCKET'),
            'url' => env('AWS_URL'),
            'endpoint' => env('AWS_ENDPOINT'),
            'use_path_style_endpoint' => env('AWS_USE_PATH_STYLE_ENDPOINT', false),
            'throw' => false,
            'report' => false,
        ],

    ],

    /*
    |--------------------------------------------------------------------------
    | Symbolic Links
    |--------------------------------------------------------------------------
    |
    | Here you may configure the symbolic links that will be created when the
    | `storage:link` Artisan command is executed. The array keys should be
    | the locations of the links and the values should be their targets.
    |
    */

    'links' => [
        public_path('storage') => storage_path('app/public'),
    ],

];
