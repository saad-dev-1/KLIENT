<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Mail\PaymentSubmittedMail;
use App\Models\Activity;
use App\Models\PaymentRequest;
use App\Models\User;
use App\Services\ManualPayments;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\URL;
use Illuminate\Support\Str;
use Throwable;

/**
 * The user sends the transaction ID of a bank or wallet payment; the owner
 * confirms it from a signed link in an email. Nothing here takes money:
 * it only records what the user says they paid.
 */
class ManualPaymentController extends Controller
{
    public function __construct(private ManualPayments $manual) {}

    public function store(Request $request)
    {
        $user = $request->user();

        if (config('app.demo_enabled') && $user->email === config('app.demo_email')) {
            return response()->json(['message' => 'The demo account already has every feature. Create your own account to subscribe.'], 403);
        }

        if (! $this->manual->enabled()) {
            return response()->json(['message' => 'Payments are not switched on yet. Please check back soon.'], 503);
        }

        $data = $request->validate([
            'plan' => 'required|string|in:pro,business',
            'method' => 'required|string|in:'.implode(',', $this->manual->methods()),
            'reference' => ['required', 'string', 'min:4', 'max:100', 'regex:/^[A-Za-z0-9\-_.\/ ]+$/'],
            'proof' => 'nullable|file|mimes:jpg,jpeg,png,webp,pdf|max:5120',
        ], [
            'reference.regex' => 'Use the transaction ID exactly as it appears on your receipt.',
        ]);

        // Moving down from Business to Pro is not a payment we take here.
        if (User::planRank($data['plan']) < User::planRank($user->plan)) {
            return response()->json(['message' => "You are already on {$user->planConfig()['name']}."], 409);
        }

        if (PaymentRequest::where('user_id', $user->id)->where('status', 'pending')->exists()) {
            return response()->json(['message' => 'Your last payment is still being checked. You will get a notification as soon as it is confirmed.'], 409);
        }

        $reference = Str::upper(trim($data['reference']));
        if (PaymentRequest::where('method', $data['method'])->where('reference', $reference)->exists()) {
            return response()->json([
                'message' => 'This transaction ID has already been sent.',
                'errors' => ['reference' => ['This transaction ID has already been sent.']],
            ], 422);
        }

        $proofPath = null;
        if ($request->hasFile('proof')) {
            try {
                $proofPath = $request->file('proof')->storeAs(
                    'payment-proofs/'.$user->id,
                    Str::random(40).'.'.strtolower($request->file('proof')->extension()),
                    config('filesystems.attachments_disk')
                );
            } catch (Throwable $e) {
                report($e);
                $proofPath = false;
            }

            // Do not record a payment whose screenshot never reached storage.
            if (! $proofPath) {
                return response()->json(['message' => 'The screenshot could not be saved. Please try again, or send the payment without it.'], 503);
            }
        }

        $payment = PaymentRequest::create([
            'user_id' => $user->id,
            'plan' => $data['plan'],
            'amount' => config("billing.plans.{$data['plan']}.price"),
            'currency' => config('billing.currency'),
            'method' => $data['method'],
            'reference' => $reference,
            'proof_path' => $proofPath,
        ]);
        $payment->status = 'pending';

        Activity::log($user->id, 'billing', 'payment_submitted',
            'Payment sent for Klient '.config("billing.plans.{$data['plan']}.name").'. We will confirm it shortly.');

        try {
            Mail::to(config('billing.manual.admin_email'))->send(new PaymentSubmittedMail($payment, $this->reviewUrl($payment)));
        } catch (Throwable $e) {
            // The request is saved either way; the owner can still find it.
            report($e);
        }

        return response()->json([
            'message' => 'Payment sent. Your plan switches on as soon as it is confirmed.',
            'payment' => $payment->summary(),
        ], 201);
    }

    /** Page the owner opens from the email. GET only shows; the buttons POST. */
    public function review(Request $request, PaymentRequest $payment)
    {
        return response()->view('billing.review-payment', [
            'payment' => $payment->load('user'),
            'approveUrl' => $this->signed('billing.manual.approve', $payment),
            'rejectUrl' => $this->signed('billing.manual.reject', $payment),
            'proofUrl' => $payment->proof_path ? $this->signed('billing.manual.proof', $payment) : null,
            'done' => null,
        ])->header('Content-Type', 'text/html');
    }

    public function approve(PaymentRequest $payment)
    {
        $ok = $this->manual->approve($payment);

        return $this->result($payment->fresh(), $ok ? 'Payment confirmed. The plan is now active.' : 'This payment was already '.$payment->fresh()->status.'.');
    }

    public function reject(Request $request, PaymentRequest $payment)
    {
        $note = Str::limit(trim((string) $request->input('note')), 200, '') ?: null;
        $ok = $this->manual->reject($payment, $note);

        return $this->result($payment->fresh(), $ok ? 'Payment rejected. The user has been told.' : 'This payment was already '.$payment->fresh()->status.'.');
    }

    public function proof(PaymentRequest $payment)
    {
        $disk = Storage::disk(config('filesystems.attachments_disk'));
        abort_unless($payment->proof_path && $disk->exists($payment->proof_path), 404);

        return $disk->response($payment->proof_path);
    }

    private function result(PaymentRequest $payment, string $message)
    {
        return response()->view('billing.review-payment', [
            'payment' => $payment->load('user'),
            'approveUrl' => null,
            'rejectUrl' => null,
            'proofUrl' => $payment->proof_path ? $this->signed('billing.manual.proof', $payment) : null,
            'done' => $message,
        ])->header('Content-Type', 'text/html');
    }

    private function reviewUrl(PaymentRequest $payment): string
    {
        return $this->signed('billing.manual.review', $payment);
    }

    private function signed(string $route, PaymentRequest $payment): string
    {
        return URL::temporarySignedRoute($route, now()->addDays(config('billing.manual.review_link_days')), ['payment' => $payment->id]);
    }
}
