<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Support\ErrorAlerts;
use Illuminate\Http\Request;
use Illuminate\Http\Response;

/** Pages that crash in a visitor's browser report here, so the owner hears about it. */
class ClientErrorController extends Controller
{
    public function store(Request $request): Response
    {
        $report = $request->validate([
            'message' => ['required', 'string', 'max:1000'],
            'url' => ['nullable', 'string', 'max:500'],
            'source' => ['nullable', 'string', 'max:500'],
            'line' => ['nullable', 'integer'],
            'stack' => ['nullable', 'string', 'max:4000'],
        ]);

        ErrorAlerts::browser($report);

        return response()->noContent();
    }
}
