<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureEmailIsVerified
{
    public function handle(Request $request, Closure $next): Response
    {
        if ($request->user()?->mustVerifyEmail()) {
            return response()->json([
                'message' => 'Please confirm your email address first.',
                'code' => 'email_unverified',
            ], 403);
        }

        return $next($request);
    }
}
