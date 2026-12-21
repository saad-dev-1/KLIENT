<?php

namespace App\Mail;

use App\Services\EmailVerification;
use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class VerifyEmailMail extends Mailable
{
    use Queueable, SerializesModels;

    public function __construct(public string $name, public string $code, public bool $signIn = false) {}

    public function envelope(): Envelope
    {
        return new Envelope(subject: $this->signIn ? 'Your Klient sign-in code' : 'Your Klient verification code');
    }

    public function content(): Content
    {
        return new Content(view: 'emails.verify-email', with: ['minutes' => EmailVerification::EXPIRES_MINUTES]);
    }
}
