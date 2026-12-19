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
    public function register(): void
    {
        //
    }

    public function boot(): void
    {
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
    }
}
