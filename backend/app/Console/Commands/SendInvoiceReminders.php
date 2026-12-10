<?php

namespace App\Console\Commands;

use App\Mail\InvoiceMail;
use App\Models\Activity;
use App\Models\Invoice;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;

class SendInvoiceReminders extends Command
{
    protected $signature = 'invoices:send-reminders';

    protected $description = 'Email a polite reminder for overdue invoices (Pro plan), at most once a week per invoice';

    /** Days between two reminders for the same invoice. */
    private const INTERVAL_DAYS = 7;

    public function handle(): int
    {
        $sent = 0;

        $invoices = Invoice::with(['client', 'items', 'user'])
            ->where('status', 'overdue')
            ->whereHas('client', fn ($q) => $q->whereNotNull('email')->where('email', '!=', ''))
            ->whereHas('user', fn ($q) => $q->whereIn('plan', $this->plansWithReminders()))
            ->where(fn ($q) => $q->whereNull('reminded_at')
                ->orWhere('reminded_at', '<=', now()->subDays(self::INTERVAL_DAYS)))
            ->limit(100)
            ->get();

        foreach ($invoices as $invoice) {
            // The shared demo account's clients are made up: never email them.
            if (config('app.demo_enabled') && $invoice->user->email === config('app.demo_email')) {
                continue;
            }

            try {
                Mail::to($invoice->client->email)->send(new InvoiceMail($invoice, null, isReminder: true));
            } catch (\Throwable $e) {
                Log::warning('Invoice reminder failed', ['invoice_id' => $invoice->id, 'error' => $e->getMessage()]);

                continue;
            }

            $invoice->forceFill(['reminded_at' => now()])->saveQuietly();
            Activity::log($invoice->user_id, 'invoice', 'reminded', "Reminder sent for invoice {$invoice->number}");
            $sent++;
        }

        $this->info("Sent {$sent} reminder(s).");

        return self::SUCCESS;
    }

    /** @return list<string> */
    private function plansWithReminders(): array
    {
        return collect(config('billing.plans'))
            ->filter(fn ($plan) => $plan['features']['invoice_reminders'] ?? false)
            ->keys()
            ->all();
    }
}
