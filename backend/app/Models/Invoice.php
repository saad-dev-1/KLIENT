<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Invoice extends Model
{
    use HasFactory;

    public const STATUSES = ['draft', 'sent', 'paid', 'overdue'];

    protected $fillable = [
        'user_id',
        'client_id',
        'number',
        'status',
        'subtotal',
        'discount',
        'tax_rate',
        'tax_amount',
        'total',
        'issue_date',
        'due_date',
        'sent_at',
        'paid_at',
        'notes',
    ];

    protected $casts = [
        'issue_date' => 'date',
        'due_date' => 'date',
        'sent_at' => 'datetime',
        'paid_at' => 'datetime',
        'subtotal' => 'decimal:2',
        'discount' => 'decimal:2',
        'tax_rate' => 'decimal:2',
        'tax_amount' => 'decimal:2',
        'total' => 'decimal:2',
    ];

    public function user()
    {
        return $this->belongsTo(User::class);
    }

    public function client()
    {
        return $this->belongsTo(Client::class);
    }

    public function items()
    {
        return $this->hasMany(InvoiceItem::class);
    }

    /**
     * Work out subtotal, tax and total for a set of line items.
     * Tax is applied after the discount. Amounts are rounded to cents.
     *
     * @param  array<int, array{quantity: float|int|string, rate: float|int|string}>  $items
     * @return array{subtotal: float, discount: float, tax_rate: float, tax_amount: float, total: float}
     */
    public static function calculateTotals(array $items, float $discount = 0, float $taxRate = 0): array
    {
        $subtotal = 0.0;
        foreach ($items as $item) {
            $subtotal += round((float) $item['quantity'] * (float) $item['rate'], 2);
        }

        $discount = min(max($discount, 0), $subtotal);
        $taxable = $subtotal - $discount;
        $taxAmount = round($taxable * $taxRate / 100, 2);

        return [
            'subtotal' => round($subtotal, 2),
            'discount' => round($discount, 2),
            'tax_rate' => round($taxRate, 2),
            'tax_amount' => $taxAmount,
            'total' => round($taxable + $taxAmount, 2),
        ];
    }
}
