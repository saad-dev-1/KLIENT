<?php

namespace Tests\Feature;

use App\Mail\InvoiceMail;
use App\Models\Client;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Mail;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class InvoiceTest extends TestCase
{
    use RefreshDatabase;

    private User $user;

    protected function setUp(): void
    {
        parent::setUp();
        $this->user = User::factory()->pro()->create();
        Sanctum::actingAs($this->user);
    }

    private function createInvoice(array $overrides = []): array
    {
        return $this->postJson('/api/invoices', [
            'issue_date' => '2026-03-01',
            'due_date' => '2026-03-15',
            'items' => [
                ['description' => 'Design', 'quantity' => 2, 'rate' => 150],
                ['description' => 'Development', 'quantity' => 1.5, 'rate' => 100],
            ],
            ...$overrides,
        ])->assertCreated()->json();
    }

    public function test_totals_include_discount_and_tax(): void
    {
        $invoice = $this->createInvoice(['discount' => 50, 'tax_rate' => 10]);

        // subtotal 450, minus 50 discount = 400, plus 10% tax = 440
        $this->assertEquals(450, $invoice['subtotal']);
        $this->assertEquals(40, $invoice['tax_amount']);
        $this->assertEquals(440, $invoice['total']);
        $this->assertSame('draft', $invoice['status']);
    }

    public function test_numbers_increase_per_user(): void
    {
        $this->assertSame('INV-0001', $this->createInvoice()['number']);
        $this->assertSame('INV-0002', $this->createInvoice()['number']);
    }

    public function test_editing_items_recalculates_the_total(): void
    {
        $invoice = $this->createInvoice();

        $this->putJson("/api/invoices/{$invoice['id']}", [
            'items' => [['description' => 'Flat fee', 'quantity' => 1, 'rate' => 999]],
        ])->assertOk()->assertJsonPath('total', '999.00');
    }

    public function test_paid_invoices_are_locked_and_record_when_they_were_paid(): void
    {
        $invoice = $this->createInvoice();

        $this->postJson("/api/invoices/{$invoice['id']}/mark-paid")->assertOk()->assertJsonPath('status', 'paid');
        $this->assertNotNull($this->user->invoices()->first()->paid_at);

        $this->putJson("/api/invoices/{$invoice['id']}", [
            'items' => [['description' => 'Changed', 'quantity' => 1, 'rate' => 1]],
        ])->assertUnprocessable();

        // Moving it back out of "paid" is allowed and clears the date.
        $this->putJson("/api/invoices/{$invoice['id']}", ['status' => 'sent'])->assertOk();
        $this->assertNull($this->user->invoices()->first()->paid_at);
    }

    public function test_sending_emails_the_client_and_marks_the_invoice_sent(): void
    {
        Mail::fake();
        $client = Client::factory()->for($this->user)->create(['email' => 'client@example.com']);
        $invoice = $this->createInvoice(['client_id' => $client->id]);

        $this->postJson("/api/invoices/{$invoice['id']}/send")->assertOk()->assertJsonPath('invoice.status', 'sent');

        Mail::assertSent(InvoiceMail::class, function (InvoiceMail $mail) {
            $this->assertStringContainsString('Amount due', $mail->render());
            $this->assertCount(1, $mail->attachments());

            return $mail->hasTo('client@example.com');
        });
    }

    public function test_sending_needs_a_client_email(): void
    {
        Mail::fake();
        $invoice = $this->createInvoice();

        $this->postJson("/api/invoices/{$invoice['id']}/send")->assertUnprocessable();
        Mail::assertNothingSent();
    }

    public function test_the_pdf_downloads(): void
    {
        $invoice = $this->createInvoice(['discount' => 10, 'tax_rate' => 5]);

        $this->get("/api/invoices/{$invoice['id']}/pdf")
            ->assertOk()
            ->assertHeader('content-type', 'application/pdf');
    }

    public function test_overdue_command_marks_only_late_sent_invoices(): void
    {
        $late = $this->createInvoice(['issue_date' => '2020-01-01', 'due_date' => '2020-01-10']);
        $draft = $this->createInvoice(['issue_date' => '2020-01-01', 'due_date' => '2020-01-10']);
        $this->putJson("/api/invoices/{$late['id']}", ['status' => 'sent'])->assertOk();

        $this->artisan('invoices:mark-overdue')->assertSuccessful();

        $this->assertSame('overdue', $this->user->invoices()->find($late['id'])->status);
        $this->assertSame('draft', $this->user->invoices()->find($draft['id'])->status);
    }
}
