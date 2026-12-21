<?php

namespace App\Http\Controllers;

use Illuminate\Foundation\Auth\Access\AuthorizesRequests;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

abstract class Controller
{
    use AuthorizesRequests;

    /** Before validation, so the unique rule sees the address as it is stored. */
    protected function lowercaseEmail(Request $request): void
    {
        if (is_string($email = $request->input('email'))) {
            $request->merge(['email' => strtolower(trim($email))]);
        }
    }

    /**
     * 402 Payment Required, in a shape the frontend recognises and answers
     * with its upgrade dialog.
     */
    protected function planLimitResponse(string $message, string $feature): JsonResponse
    {
        return response()->json([
            'message' => $message,
            'code' => 'plan_limit',
            'feature' => $feature,
        ], 402);
    }
}
