<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Mail\InvoiceMail;
use App\Models\Invoice;
use App\Models\User;
use Barryvdh\DomPDF\Facade\Pdf;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use Illuminate\Validation\Rule;

class InvoiceController extends Controller
{
    public function index(Request $request)
    {
        $invoices = $request->user()
            ->invoices()
            ->with('client:id,name,email')
            ->withCount('items')
            ->orderByDesc('issue_date')
            ->latest('id')
            ->get();

        return response()->json($invoices);
    }

    public function store(Request $request)
    {
        $validated = $this->validateInvoice($request, creating: true);

        // Two requests can pick the same next number at once; the unique
        // index rejects the second, so try again with a fresh number.
        $invoice = retry(3, fn () => DB::transaction(function () use ($request, $validated) {
            $totals = Invoice::calculateTotals(
                $validated['items'],
                (float) ($validated['discount'] ?? 0),
                (float) ($validated['tax_rate'] ?? 0),
            );

            $invoice = $request->user()->invoices()->create([
                'client_id' => $validated['client_id'] ?? null,
                'number' => $this->nextInvoiceNumber($request->user()),
                'status' => 'draft',
                'issue_date' => $validated['issue_date'],
                'due_date' => $validated['due_date'],
                'notes' => $validated['notes'] ?? null,
                ...$totals,
            ]);

            $this->saveItems($invoice, $validated['items']);

            return $invoice;
        }), 50, fn ($e) => $e instanceof UniqueConstraintViolationException);

        return response()->json($invoice->load('client:id,name,email', 'items'), 201);
    }

    public function show(Invoice $invoice)
    {
        $this->authorize('view', $invoice);

        return response()->json($invoice->load('client', 'items'));
    }

    public function update(Request $request, Invoice $invoice)
    {
        $this->authorize('update', $invoice);

        $validated = $this->validateInvoice($request, creating: false);

        // A paid invoice is a financial record: only its status may change
        // (for example back to "sent" if a payment was recorded by mistake).
        $editsContent = collect($validated)->except('status')->isNotEmpty();
        if ($invoice->status === 'paid' && $editsContent) {
            return response()->json([
                'message' => 'Paid invoices cannot be edited. Change the status first.',
                'errors' => ['status' => ['Paid invoices cannot be edited. Change the status first.']],
            ], 422);
        }

        DB::transaction(function () use ($invoice, $validated) {
            $fields = collect($validated)->except(['items', 'discount', 'tax_rate'])->all();

            if (array_key_exists('status', $fields)) {
                $fields['paid_at'] = $fields['status'] === 'paid' ? ($invoice->paid_at ?? now()) : null;
                if ($fields['status'] === 'sent' && ! $invoice->sent_at) {
                    $fields['sent_at'] = now();
                }
            }

            $recalculate = isset($validated['items'])
                || array_key_exists('discount', $validated)
                || array_key_exists('tax_rate', $validated);

            if ($recalculate) {
                $items = $validated['items']
                    ?? $invoice->items->map->only(['quantity', 'rate'])->all();

                $fields = [
                    ...$fields,
                    ...Invoice::calculateTotals(
                        $items,
                        (float) ($validated['discount'] ?? $invoice->discount),
                        (float) ($validated['tax_rate'] ?? $invoice->tax_rate),
                    ),
                ];

                if (isset($validated['items'])) {
                    $invoice->items()->delete();
                    $this->saveItems($invoice, $validated['items']);
                }
            }

            $invoice->update($fields);
        });

        return response()->json($invoice->fresh()->load('client:id,name,email', 'items'));
    }

    public function destroy(Invoice $invoice)
    {
        $this->authorize('delete', $invoice);

        $invoice->delete();

        return response()->json(['message' => 'Invoice deleted.']);
    }

    public function markPaid(Invoice $invoice)
    {
        $this->authorize('update', $invoice);

        $invoice->update([
            'status' => 'paid',
            'paid_at' => $invoice->paid_at ?? now(),
        ]);

        return response()->json($invoice->load('client:id,name,email', 'items'));
    }

    /**
     * Email the invoice PDF to the client and mark it as sent.
     */
    public function send(Request $request, Invoice $invoice)
    {
        $this->authorize('update', $invoice);

        if (! $request->user()->hasFeature('send_invoices')) {
            return $this->planLimitResponse(
                'Emailing invoices to clients is part of Pro. You can still download the PDF and send it yourself.',
                'send_invoices'
            );
        }

        $validated = $request->validate([
            'message' => 'nullable|string|max:2000',
        ]);

        $invoice->load('client', 'items', 'user');

        if (! $invoice->client?->email) {
            return response()->json([
                'message' => 'Add an email address to this client before sending the invoice.',
            ], 422);
        }

        // The shared demo account's clients are made up: never email them.
        $isDemo = config('app.demo_enabled') && $invoice->user->email === config('app.demo_email');

        try {
            $isDemo || Mail::to($invoice->client->email)->send(
                new InvoiceMail($invoice, $validated['message'] ?? null)
            );
        } catch (\Throwable $e) {
            Log::error('Invoice email failed', ['invoice_id' => $invoice->id, 'error' => $e->getMessage()]);

            return response()->json([
                'message' => 'The email could not be sent. Please try again later.',
            ], 502);
        }

        $invoice->update([
            'status' => $invoice->status === 'paid' ? 'paid' : 'sent',
            'sent_at' => now(),
        ]);

        return response()->json([
            'message' => $isDemo
                ? 'Demo account: the invoice is marked as sent, but no email was sent.'
                : "Invoice sent to {$invoice->client->email}.",
            'invoice' => $invoice->fresh()->load('client:id,name,email', 'items'),
        ]);
    }

    public function downloadPdf(Invoice $invoice)
    {
        $this->authorize('view', $invoice);

        return self::renderPdf($invoice)->download("{$invoice->number}.pdf");
    }

    public static function renderPdf(Invoice $invoice)
    {
        $invoice->loadMissing('client', 'items', 'user');

        return Pdf::loadView('invoice-klient', ['invoice' => $invoice]);
    }

    private function validateInvoice(Request $request, bool $creating): array
    {
        $sometimes = $creating ? 'required' : 'sometimes';

        return $request->validate([
            // Only the user's own clients can be billed.
            'client_id' => [
                'nullable',
                Rule::exists('clients', 'id')->where('user_id', $request->user()->id),
            ],
            // New invoices always start as drafts.
            'status' => $creating ? 'exclude' : ['sometimes', Rule::in(Invoice::STATUSES)],
            'issue_date' => "$sometimes|date",
            'due_date' => "$sometimes|date|after_or_equal:issue_date",
            'notes' => 'nullable|string|max:5000',
            'discount' => 'sometimes|nullable|numeric|min:0|max:9999999999',
            'tax_rate' => 'sometimes|nullable|numeric|min:0|max:100',
            'items' => "$sometimes|array|min:1|max:100",
            'items.*.description' => 'required_with:items|string|max:255',
            'items.*.quantity' => 'required_with:items|numeric|min:0.01|max:1000000',
            'items.*.rate' => 'required_with:items|numeric|min:0|max:100000000',
        ]);
    }

    private function saveItems(Invoice $invoice, array $items): void
    {
        foreach ($items as $item) {
            $invoice->items()->create([
                'description' => $item['description'],
                'quantity' => $item['quantity'],
                'rate' => $item['rate'],
                'amount' => round((float) $item['quantity'] * (float) $item['rate'], 2),
            ]);
        }
    }

    private function nextInvoiceNumber(User $user): string
    {
        $last = $user->invoices()
            ->pluck('number')
            ->map(fn ($n) => (int) preg_replace('/\D/', '', $n))
            ->max() ?? 0;

        return 'INV-'.str_pad((string) ($last + 1), 4, '0', STR_PAD_LEFT);
    }
}
