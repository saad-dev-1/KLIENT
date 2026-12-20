<?php

namespace App\Mail;

use App\Models\PaymentRequest;
use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

/** Tells the user their manual payment was confirmed or rejected. */
class PaymentReviewedMail extends Mailable
{
    use Queueable, SerializesModels;

    public function __construct(public PaymentRequest $payment) {}

    public function envelope(): Envelope
    {
        $plan = config("billing.plans.{$this->payment->plan}.name");

        return new Envelope(subject: $this->payment->status === 'approved'
            ? "Payment confirmed: Klient {$plan} is active"
            : 'We could not confirm your Klient payment');
    }

    public function content(): Content
    {
        return new Content(view: 'emails.payment-reviewed');
    }
}
