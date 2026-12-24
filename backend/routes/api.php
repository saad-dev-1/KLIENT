<?php

use App\Http\Controllers\Api\AdminPaymentController;
use App\Http\Controllers\Api\AttachmentController;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\BillingController;
use App\Http\Controllers\Api\ClientController;
use App\Http\Controllers\Api\ClientErrorController;
use App\Http\Controllers\Api\CronController;
use App\Http\Controllers\Api\DashboardController;
use App\Http\Controllers\Api\EmailVerificationController;
use App\Http\Controllers\Api\InvoiceController;
use App\Http\Controllers\Api\ManualPaymentController;
use App\Http\Controllers\Api\NotificationController;
use App\Http\Controllers\Api\PasswordResetController;
use App\Http\Controllers\Api\ProjectController;
use App\Http\Controllers\Api\PublicController;
use App\Http\Controllers\Api\SettingsController;
use App\Http\Controllers\Api\TaskController;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| Public routes
|--------------------------------------------------------------------------
| Rate limits (requests per minute) slow down password guessing and spam.
*/

Route::middleware('throttle:10,1')->group(function () {
    Route::post('/register', [AuthController::class, 'register']);
    Route::post('/login', [AuthController::class, 'login'])->middleware('throttle:login');
    Route::post('/demo', [AuthController::class, 'demo']);
    Route::post('/reset-password', [PasswordResetController::class, 'resetPassword']);
});

Route::post('/forgot-password', [PasswordResetController::class, 'sendResetLink'])
    ->middleware('throttle:3,1');

// Daily jobs for hosts without a scheduler process (Vercel Cron).
Route::get('/cron/daily', [CronController::class, 'daily'])->middleware('throttle:10,1');

// Crashes in visitors' browsers, emailed to the owner
Route::post('/client-errors', [ClientErrorController::class, 'store'])->middleware('throttle:10,1');

// Safepay calls this; the controller checks its signature.
Route::post('/safepay/webhook', [BillingController::class, 'webhook'])->middleware('throttle:120,1');

// Manual payments: the owner opens these from the signed link in the email.
// The GET page only shows the payment; confirming or rejecting is a POST.
Route::middleware(['signed', 'throttle:30,1'])->prefix('billing/manual/{payment}')->group(function () {
    Route::get('/review', [ManualPaymentController::class, 'review'])->name('billing.manual.review');
    Route::post('/approve', [ManualPaymentController::class, 'approve'])->name('billing.manual.approve');
    Route::post('/reject', [ManualPaymentController::class, 'reject'])->name('billing.manual.reject');
    Route::get('/proof', [ManualPaymentController::class, 'proof'])->name('billing.manual.proof');
});

// Client-facing share page
Route::get('/public/projects/{token}', [PublicController::class, 'showProject'])
    ->middleware('throttle:60,1');
Route::post('/public/projects/{token}/feedback', [PublicController::class, 'submitFeedback'])
    ->middleware('throttle:5,1');

// Owner (Bearer token), or a visitor with the project's share token
Route::get('/attachments/{attachment}/download', [AttachmentController::class, 'download'])
    ->middleware('throttle:60,1')
    ->name('attachments.download');

/*
|--------------------------------------------------------------------------
| Authenticated routes
|--------------------------------------------------------------------------
*/

Route::middleware(['auth:sanctum', 'throttle:api'])->group(function () {
    Route::get('/me', [AuthController::class, 'me']);
    Route::post('/logout', [AuthController::class, 'logout']);

    Route::post('/email/verify', [EmailVerificationController::class, 'verify'])->middleware('throttle:code-check');
    Route::post('/email/resend', [EmailVerificationController::class, 'resend'])->middleware('throttle:email-code');
    // Open before the email is confirmed, so a mistyped address can be fixed.
    Route::put('/settings/profile', [SettingsController::class, 'updateProfile'])->middleware('throttle:code-check');
});

Route::middleware(['auth:sanctum', 'throttle:api', 'email.verified'])->group(function () {
    Route::get('/billing', [BillingController::class, 'show']);
    Route::post('/billing/checkout', [BillingController::class, 'checkout'])->middleware('throttle:10,1');
    Route::post('/billing/cancel', [BillingController::class, 'cancel'])->middleware('throttle:10,1');
    Route::post('/billing/manual', [ManualPaymentController::class, 'store'])->middleware('throttle:5,1');

    // The owner's Payments page (only the BILLING_ADMIN_EMAIL account).
    Route::prefix('admin/payments')->group(function () {
        Route::get('/', [AdminPaymentController::class, 'index']);
        Route::post('/{payment}/approve', [AdminPaymentController::class, 'approve'])->middleware('throttle:30,1');
        Route::post('/{payment}/reject', [AdminPaymentController::class, 'reject'])->middleware('throttle:30,1');
        Route::get('/{payment}/proof-link', [AdminPaymentController::class, 'proofLink']);
    });
    Route::get('/admin/storage-check', [AdminPaymentController::class, 'storageCheck'])->middleware('throttle:5,1');
    Route::post('/admin/mail-test', [AdminPaymentController::class, 'mailTest'])->middleware('throttle:3,1');

    Route::get('/dashboard', [DashboardController::class, 'index']);

    Route::get('/notifications', [NotificationController::class, 'index']);
    Route::post('/notifications/mark-read', [NotificationController::class, 'markAsRead']);

    Route::put('/settings/password', [SettingsController::class, 'updatePassword']);
    Route::put('/settings/currency', [SettingsController::class, 'updateCurrency']);
    Route::put('/settings/branding', [SettingsController::class, 'updateBranding']);

    // After the free trial ends, the work itself is read-only until a plan is paid for.
    Route::middleware('plan.active')->group(function () {
        Route::apiResource('clients', ClientController::class);

        Route::apiResource('projects', ProjectController::class);
        Route::post('projects/{project}/share', [ProjectController::class, 'share']);
        Route::delete('projects/{project}/unshare', [ProjectController::class, 'unshare']);
        Route::delete('projects/{project}/feedback', [ProjectController::class, 'clearFeedback']);

        Route::get('projects/{project}/attachments', [AttachmentController::class, 'index']);
        Route::post('projects/{project}/attachments', [AttachmentController::class, 'upload']);
        Route::delete('attachments/{attachment}', [AttachmentController::class, 'destroy']);

        Route::get('/tasks', [TaskController::class, 'indexAll']);
        Route::put('/tasks/reorder', [TaskController::class, 'reorder']);
        Route::get('projects/{project}/tasks', [TaskController::class, 'index']);
        Route::post('projects/{project}/tasks', [TaskController::class, 'store']);
        Route::put('tasks/{task}', [TaskController::class, 'update']);
        Route::delete('tasks/{task}', [TaskController::class, 'destroy']);

        Route::apiResource('invoices', InvoiceController::class);
        Route::post('invoices/{invoice}/mark-paid', [InvoiceController::class, 'markPaid']);
        Route::post('invoices/{invoice}/send', [InvoiceController::class, 'send'])->middleware('throttle:10,1');
        Route::get('invoices/{invoice}/pdf', [InvoiceController::class, 'downloadPdf']);
    });
});
