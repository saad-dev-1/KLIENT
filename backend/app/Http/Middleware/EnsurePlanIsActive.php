<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * After the free trial ends without a plan, the account is read-only: the
 * data stays and can be opened and downloaded, but nothing new can be saved
 * until a plan is paid for. Billing and account settings stay open.
 */
class EnsurePlanIsActive
{
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();

        if ($user?->isLocked() && ! $request->isMethodSafe()) {
            return response()->json([
                'message' => 'Your 30-day free trial has ended. Choose a plan to keep working. Your data is safe.',
                'code' => 'plan_limit',
                'feature' => 'trial_ended',
            ], 402);
        }

        return $next($request);
    }
}
