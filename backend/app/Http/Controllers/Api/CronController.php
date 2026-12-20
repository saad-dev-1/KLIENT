<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Artisan;

/**
 * Runs the daily jobs on hosts without a long-running scheduler.
 * Vercel Cron calls this route with "Authorization: Bearer <CRON_SECRET>".
 */
class CronController extends Controller
{
    public function daily(Request $request): JsonResponse
    {
        $secret = (string) config('app.cron_secret');

        if ($secret === '' || ! hash_equals('Bearer '.$secret, (string) $request->header('Authorization'))) {
            abort(404);
        }

        $ran = ['invoices:mark-overdue', 'invoices:send-reminders', 'billing:expire', 'billing:remind-ending', 'sanctum:prune-expired'];
        Artisan::call('invoices:mark-overdue');
        Artisan::call('billing:expire');
        Artisan::call('billing:remind-ending');
        Artisan::call('invoices:send-reminders');
        Artisan::call('sanctum:prune-expired', ['--hours' => 24]);

        if (config('app.demo_enabled')) {
            Artisan::call('demo:reset');
            $ran[] = 'demo:reset';
        }

        return response()->json(['ran' => $ran]);
    }
}
