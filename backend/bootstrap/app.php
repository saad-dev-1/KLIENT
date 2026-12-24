<?php

use App\Http\Middleware\EnsureEmailIsVerified;
use App\Http\Middleware\EnsurePlanIsActive;
use App\Http\Middleware\ForceJsonResponse;
use App\Http\Middleware\SecurityHeaders;
use App\Support\ErrorAlerts;
use Illuminate\Auth\AuthenticationException;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\Request;

$app = Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        api: __DIR__.'/../routes/api.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware) {
        // Vercel ends HTTPS at its proxy; trust its X-Forwarded-* headers so
        // URLs (signed payment review links included) are built with https://.
        $middleware->trustProxies(at: '*');

        $middleware->alias([
            'email.verified' => EnsureEmailIsVerified::class,
            'plan.active' => EnsurePlanIsActive::class,
        ]);
        $middleware->append(SecurityHeaders::class);

        $middleware->api(prepend: [
            ForceJsonResponse::class,
        ]);
    })
    ->withExceptions(function (Exceptions $exceptions) {
        // Email the owner about errors on the live site (still logged as well).
        $exceptions->report(function (Throwable $e) {
            ErrorAlerts::exception($e);
        });

        $exceptions->render(function (AuthenticationException $e, Request $request) {
            if ($request->is('api/*') || $request->expectsJson()) {
                return response()->json([
                    'message' => 'Unauthenticated.',
                ], 401);
            }
        });
    })->create();

// On Vercel only /tmp is writable, so keep compiled views, PDF fonts and uploads there.
if (getenv('VERCEL')) {
    $storage = '/tmp/storage';
    foreach (['app/private', 'app/public', 'framework/cache/data', 'framework/views', 'logs', 'fonts'] as $dir) {
        if (! is_dir("$storage/$dir")) {
            mkdir("$storage/$dir", 0755, true);
        }
    }
    $app->useStoragePath($storage);
}

return $app;
