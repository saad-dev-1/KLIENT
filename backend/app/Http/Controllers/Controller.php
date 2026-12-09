<?php

namespace App\Http\Controllers;

use Illuminate\Foundation\Auth\Access\AuthorizesRequests;
use Illuminate\Http\JsonResponse;

abstract class Controller
{
    use AuthorizesRequests;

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
