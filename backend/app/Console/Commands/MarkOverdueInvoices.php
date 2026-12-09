<?php

namespace App\Console\Commands;

use App\Models\Activity;
use App\Models\Invoice;
use Illuminate\Console\Command;

class MarkOverdueInvoices extends Command
{
    protected $signature = 'invoices:mark-overdue';

    protected $description = 'Mark sent invoices as overdue once their due date has passed';

    public function handle(): int
    {
        $invoices = Invoice::where('status', 'sent')
            ->whereDate('due_date', '<', today())
            ->get();

        foreach ($invoices as $invoice) {
            $invoice->update(['status' => 'overdue']);
            Activity::log($invoice->user_id, 'invoice', 'overdue', "Invoice {$invoice->number} is now overdue");
        }

        $this->info("Marked {$invoices->count()} invoice(s) as overdue.");

        return self::SUCCESS;
    }
}
