<?php

namespace App\Observers;

use App\Models\Activity;
use App\Models\Invoice;

class InvoiceObserver
{
    public function created(Invoice $invoice): void
    {
        Activity::log($invoice->user_id, 'invoice', 'created', "Invoice {$invoice->number} was created");
    }

    public function updated(Invoice $invoice): void
    {
        if (! $invoice->wasChanged('status')) {
            return;
        }

        match ($invoice->status) {
            'paid' => Activity::log($invoice->user_id, 'invoice', 'paid', "Invoice {$invoice->number} was paid"),
            'sent' => Activity::log($invoice->user_id, 'invoice', 'sent', "Invoice {$invoice->number} was sent to the client"),
            default => null,
        };
    }
}
