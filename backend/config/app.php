<?php

return [

    'name' => env('APP_NAME', 'Laravel'),

    'env' => env('APP_ENV', 'production'),

    // Never on in production, whatever APP_DEBUG says: error pages would show secrets.
    'debug' => (bool) env('APP_DEBUG', false) && env('APP_ENV', 'production') !== 'production',

    'url' => env('APP_URL', 'http://localhost'),

    // Errors on the live site are emailed here (App\Support\ErrorAlerts).
    'alert_email' => env('ALERT_EMAIL', env('BILLING_ADMIN_EMAIL', env('MAIL_FROM_ADDRESS'))),
    'error_alerts' => (bool) env('ERROR_ALERTS', env('APP_ENV') === 'production'),

    'frontend_url' => env('FRONTEND_URL', 'http://localhost:5173'),

    // One-click demo account on the login page. See DemoSeeder.
    'demo_enabled' => (bool) env('DEMO_ENABLED', false),

    // Run pending migrations on the first request after a deploy (on by default on Vercel).
    // Timestamps are stored in UTC; pages and emails show them in this zone.
    'display_timezone' => env('APP_DISPLAY_TIMEZONE', 'Asia/Karachi'),

    'auto_migrate' => (bool) env('AUTO_MIGRATE', (bool) env('VERCEL')),
    'demo_email' => env('DEMO_EMAIL', 'demo@klient.app'),

    // New accounts confirm their email with a code before using the app, and
    // the owner enters one at sign-in. Needs working mail.
    'email_verification' => (bool) env('EMAIL_VERIFICATION', true),

    // Shared secret for the daily cron route (Vercel Cron sends it as a bearer token).
    'cron_secret' => env('CRON_SECRET'),

    'timezone' => 'UTC',

    'locale' => env('APP_LOCALE', 'en'),

    'fallback_locale' => env('APP_FALLBACK_LOCALE', 'en'),

    'faker_locale' => env('APP_FAKER_LOCALE', 'en_US'),

    'cipher' => 'AES-256-CBC',

    'key' => env('APP_KEY'),

    'previous_keys' => [
        ...array_filter(
            explode(',', env('APP_PREVIOUS_KEYS', ''))
        ),
    ],

    'maintenance' => [
        'driver' => env('APP_MAINTENANCE_DRIVER', 'file'),
        'store' => env('APP_MAINTENANCE_STORE', 'database'),
    ],

];
