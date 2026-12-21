<?php

use Illuminate\Support\Facades\Route;

// Nothing to see on the API's own address: send people to the app.
Route::get('/', fn () => redirect()->away(config('app.frontend_url')));
