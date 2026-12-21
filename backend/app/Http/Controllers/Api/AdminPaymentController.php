<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Mail\TestMail;
use App\Models\PaymentRequest;
use App\Services\ManualPayments;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\URL;
use Illuminate\Support\Str;
use Throwable;

/**
 * The owner's Payments page: every manual payment, with Confirm and Reject.
 * The same actions as the signed email link, for when an email is missed or
 * its link has expired. Only the BILLING_ADMIN_EMAIL account may use it.
 */
class AdminPaymentController extends Controller
{
    public function __construct(private ManualPayments $manual) {}

    public function index(Request $request)
    {
        $this->ownerOnly($request);

        $status = $request->query('status', 'pending');
        abort_unless(in_array($status, ['pending', 'approved', 'rejected', 'all'], true), 422, 'Unknown status.');

        $payments = PaymentRequest::with('user')
            ->when($status !== 'all', fn ($q) => $q->where('status', $status))
            ->latest()
            ->paginate(25);

        $counts = PaymentRequest::selectRaw('status, count(*) as total')->groupBy('status')->pluck('total', 'status');

        return response()->json([
            'data' => $payments->getCollection()->map->adminSummary()->values(),
            'meta' => [
                'current_page' => $payments->currentPage(),
                'last_page' => $payments->lastPage(),
                'total' => $payments->total(),
            ],
            'counts' => [
                'pending' => (int) ($counts['pending'] ?? 0),
                'approved' => (int) ($counts['approved'] ?? 0),
                'rejected' => (int) ($counts['rejected'] ?? 0),
            ],
            'timezone' => config('app.display_timezone'),
        ]);
    }

    public function approve(Request $request, PaymentRequest $payment)
    {
        $this->ownerOnly($request);

        if (! $this->manual->approve($payment)) {
            return response()->json(['message' => 'This payment was already '.$payment->fresh()->status.'.'], 409);
        }

        return response()->json([
            'message' => 'Payment confirmed. The plan is now active.',
            'payment' => $payment->fresh('user')->adminSummary(),
        ]);
    }

    public function reject(Request $request, PaymentRequest $payment)
    {
        $this->ownerOnly($request);

        $data = $request->validate(['note' => 'nullable|string|max:200']);
        $note = trim((string) ($data['note'] ?? '')) ?: null;

        if (! $this->manual->reject($payment, $note)) {
            return response()->json(['message' => 'This payment was already '.$payment->fresh()->status.'.'], 409);
        }

        return response()->json([
            'message' => 'Payment rejected. The user has been told.',
            'payment' => $payment->fresh('user')->adminSummary(),
        ]);
    }

    /** A short-lived signed link to the screenshot, so it opens in a new tab. */
    public function proofLink(Request $request, PaymentRequest $payment)
    {
        $this->ownerOnly($request);

        $disk = Storage::disk(config('filesystems.attachments_disk'));
        abort_unless($payment->proof_path && $disk->exists($payment->proof_path), 404, 'The screenshot is no longer stored.');

        return response()->json([
            'url' => URL::temporarySignedRoute('billing.manual.proof', now()->addMinutes(10), ['payment' => $payment->id]),
            'name' => 'payment-'.$payment->id.'.'.Str::afterLast($payment->proof_path, '.'),
        ]);
    }

    /** Runs storage:check on the attachments disk, for hosts without a shell. */
    public function storageCheck(Request $request)
    {
        $this->ownerOnly($request);

        $code = Artisan::call('storage:check');

        return response()->json([
            'ok' => $code === 0,
            'disk' => config('filesystems.attachments_disk'),
            'output' => trim(Artisan::output()),
        ], $code === 0 ? 200 : 500);
    }

    /**
     * Sends one real email to the owner address only, to check the mail
     * settings. On failure it returns the mailer's own error, with the
     * password removed in case a server ever echoes it back.
     */
    public function mailTest(Request $request)
    {
        $this->ownerOnly($request);

        $to = (string) config('billing.manual.admin_email');
        $mailer = (string) config('mail.default');
        $details = [
            'to' => $to,
            'mailer' => $mailer,
            'host' => config("mail.mailers.{$mailer}.host"),
            'port' => config("mail.mailers.{$mailer}.port"),
            'from' => config('mail.from.address'),
        ];

        try {
            Mail::to($to)->send(new TestMail);
        } catch (Throwable $e) {
            $error = $this->withoutSecrets(class_basename($e).': '.$e->getMessage());
            Log::warning('Mail test failed: '.$error);

            return response()->json(['ok' => false, 'error' => $error] + $details, 500);
        }

        return response()->json(['ok' => true, 'message' => "Sent. Check the inbox (and spam) of {$to}."] + $details);
    }

    private function withoutSecrets(string $text): string
    {
        $password = (string) config('mail.mailers.smtp.password');
        $username = (string) config('mail.mailers.smtp.username');
        if ($password === '') {
            return $text;
        }

        // The password as typed, without spaces, and inside SMTP AUTH strings.
        foreach (array_unique([
            $password,
            str_replace(' ', '', $password),
            base64_encode($password),
            base64_encode("\0{$username}\0{$password}"),
        ]) as $secret) {
            $text = str_replace($secret, '[hidden]', $text);
        }

        return $text;
    }

    private function ownerOnly(Request $request): void
    {
        abort_unless($request->user()?->isBillingOwner(), 403, 'Only the owner can see payments.');

        if (! $request->user()->hasTwoFactor()) {
            abort(response()->json([
                'message' => 'Turn on two-step sign-in in Settings to use this page.',
                'code' => 'two_factor_required',
            ], 403));
        }
    }
}
