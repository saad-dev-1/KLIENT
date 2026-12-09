<?php

use Illuminate\Support\Facades\Schedule;

// Mark sent invoices as overdue once their due date has passed.
Schedule::command('invoices:mark-overdue')->dailyAt('00:10');

// Remove expired API tokens.
Schedule::command('sanctum:prune-expired --hours=24')->daily();

// Put the shared demo account back to its sample data every night.
Schedule::command('demo:reset')->dailyAt('03:00')
    ->when(fn () => config('app.demo_enabled'));
