<?php

namespace App\Mail;

use App\Models\PaymentRequest;
use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

/** Tells the owner a manual payment is waiting to be checked. */
class PaymentSubmittedMail extends Mailable
{
    use Queueable, SerializesModels;

    public function __construct(public PaymentRequest $payment, public string $reviewUrl) {}

    public function envelope(): Envelope
    {
        $plan = config("billing.plans.{$this->payment->plan}.name");

        return new Envelope(subject: "Check payment: Rs {$this->payment->amount} for Klient {$plan} ({$this->payment->user->email})");
    }

    public function content(): Content
    {
        return new Content(view: 'emails.payment-submitted');
    }
}
