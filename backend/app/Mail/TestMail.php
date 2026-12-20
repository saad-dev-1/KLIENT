<?php

namespace App\Mail;

use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

/** A one-line email the owner sends to themself to check the mail settings. */
class TestMail extends Mailable
{
    use Queueable, SerializesModels;

    public function envelope(): Envelope
    {
        return new Envelope(subject: 'Klient test email');
    }

    public function content(): Content
    {
        return new Content(htmlString: '<div style="font-family:Arial,Helvetica,sans-serif;color:#0f172a"><h2 style="margin:0 0 8px">Mail works</h2><p style="margin:0;color:#475569">This test was sent from the Payments page at '
            .e(now()->timezone(config('app.display_timezone'))->format('M j, Y g:i A T'))
            .'. Payment and invoice emails use the same settings.</p></div>');
    }
}
