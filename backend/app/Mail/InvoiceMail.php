<?php

namespace App\Mail;

use App\Http\Controllers\Api\InvoiceController;
use App\Models\Invoice;
use Illuminate\Bus\Queueable;
use Illuminate\Mail\Attachment;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Address;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class InvoiceMail extends Mailable
{
    use Queueable, SerializesModels;

    public function __construct(
        public Invoice $invoice,
        public ?string $personalMessage = null,
        public bool $isReminder = false,
    ) {}

    public function envelope(): Envelope
    {
        return new Envelope(
            replyTo: [new Address($this->invoice->user->email, $this->invoice->user->name)],
            subject: $this->isReminder
                ? "Reminder: invoice {$this->invoice->number} from {$this->invoice->user->name} is overdue"
                : "Invoice {$this->invoice->number} from {$this->invoice->user->name}",
        );
    }

    public function content(): Content
    {
        return new Content(view: 'emails.invoice');
    }

    public function attachments(): array
    {
        return [
            Attachment::fromData(
                fn () => InvoiceController::renderPdf($this->invoice)->output(),
                "{$this->invoice->number}.pdf"
            )->withMime('application/pdf'),
        ];
    }
}
