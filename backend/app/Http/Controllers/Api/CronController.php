<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Support\ErrorAlerts;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Artisan;
use Throwable;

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

        $jobs = [
            'invoices:mark-overdue' => [],
            'billing:expire' => [],
            'billing:remind-ending' => [],
            'invoices:send-reminders' => [],
            'sanctum:prune-expired' => ['--hours' => 24],
        ];
        if (config('app.demo_enabled')) {
            $jobs['demo:reset'] = [];
        }

        // One failing job does not stop the rest; the owner gets one email.
        $failed = [];
        foreach ($jobs as $command => $options) {
            try {
                if (Artisan::call($command, $options) !== 0) {
                    $failed[$command] = trim(Artisan::output());
                }
            } catch (Throwable $e) {
                report($e);
                $failed[$command] = $e->getMessage();
            }
        }

        if ($failed) {
            ErrorAlerts::send(
                'Daily jobs failed: '.implode(', ', array_keys($failed)),
                'cron|'.implode(',', array_keys($failed)),
                collect($failed)->map(fn ($out, $command) => "{$command}:\n{$out}")->implode("\n\n"),
            );
        }

        return response()->json(['ran' => array_keys($jobs), 'failed' => array_keys($failed)], $failed ? 500 : 200);
    }
}
