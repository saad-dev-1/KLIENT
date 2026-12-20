<?php

use Illuminate\Support\Facades\Schedule;

// Mark sent invoices as overdue once their due date has passed.
Schedule::command('invoices:mark-overdue')->dailyAt('00:10');

// Remind clients about overdue invoices (Pro), at most once a week each.
Schedule::command('invoices:send-reminders')->dailyAt('09:00');

// Cancelled plans end when the period already paid for is over.
Schedule::command('billing:expire')->dailyAt('00:20');
Schedule::command('billing:remind-ending')->dailyAt('05:00');

// Remove expired API tokens.
Schedule::command('sanctum:prune-expired --hours=24')->daily();

// Put the shared demo account back to its sample data every night.
Schedule::command('demo:reset')->dailyAt('03:00')
    ->when(fn () => config('app.demo_enabled'));
