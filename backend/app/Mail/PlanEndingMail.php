<?php

namespace App\Mail;

use App\Models\User;
use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

/** A few days before a manually paid month ends: pay again to keep the plan. */
class PlanEndingMail extends Mailable
{
    use Queueable, SerializesModels;

    public function __construct(public User $user) {}

    public function envelope(): Envelope
    {
        return new Envelope(subject: "Your Klient {$this->user->planConfig()['name']} plan ends soon");
    }

    public function content(): Content
    {
        return new Content(view: 'emails.plan-ending');
    }
}
