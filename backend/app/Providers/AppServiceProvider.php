<?php

namespace App\Providers;

use App\Models\Invoice;
use App\Models\Project;
use App\Models\Task;
use App\Observers\InvoiceObserver;
use App\Observers\ProjectObserver;
use App\Observers\TaskObserver;
use App\Support\MigrateOnDeploy;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    /**
     * A malformed APP_KEY (pasted with a terminal colour code, quotes or a
     * line break) only failed later as "Unsupported cipher". Fail at boot
     * with a clear message instead. The console is left alone so that
     * `php artisan key:generate` can still fix it.
     */
    public static function assertValidAppKey(string $key, bool $console = false): void
    {
        if ($console || $key === '') {
            return;
        }

        if (preg_match('/[\x00-\x1F\x7F]/', $key)) {
            throw new \RuntimeException('APP_KEY contains control characters (for example a terminal colour code). Set it to the plain output of: php artisan key:generate --show --no-ansi');
        }

        if (! str_starts_with($key, 'base64:') || strlen((string) base64_decode(substr($key, 7), true)) !== 32) {
            throw new \RuntimeException('APP_KEY must look like base64:<44 characters> (a 32-byte key). Set it to the output of: php artisan key:generate --show --no-ansi');
        }
    }

    public function register(): void
    {
        //
    }

    public function boot(): void
    {
        self::assertValidAppKey((string) config('app.key'), $this->app->runningInConsole());

        // Vercel has no release step, so new migrations run on the first request.
        if (config('app.auto_migrate') && ! $this->app->runningInConsole()) {
            MigrateOnDeploy::run();
        }

        // Activity feed, progress sync and file cleanup
        Invoice::observe(InvoiceObserver::class);
        Project::observe(ProjectObserver::class);
        Task::observe(TaskObserver::class);

        RateLimiter::for('api', fn (Request $request) => Limit::perMinute(120)
            ->by($request->user()?->id ?: $request->ip()));

        // Per account as well as per IP, so guessing one password from many
        // addresses is slowed down too.
        RateLimiter::for('login', function (Request $request) {
            $email = strtolower(trim((string) $request->string('email')));

            return [
                Limit::perMinute(5)->by('login:'.sha1($email.'|'.$request->ip())),
                Limit::perHour(50)->by('login-account:'.sha1($email)),
            ];
        });

        RateLimiter::for('email-code', fn (Request $request) => [
            Limit::perMinute(2)->by('email-code:'.$request->user()->id),
            Limit::perHour(8)->by('email-code-hour:'.$request->user()->id),
        ]);
        RateLimiter::for('code-check', fn (Request $request) => [
            Limit::perMinute(10)->by('code-check:'.$request->user()->id),
            Limit::perHour(50)->by('code-check-hour:'.$request->user()->id),
        ]);
    }
}
