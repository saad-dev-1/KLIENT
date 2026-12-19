<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

/**
 * A manual payment the user says they made, waiting for the owner to check
 * it against the bank or wallet statement.
 */
class PaymentRequest extends Model
{
    protected $fillable = ['user_id', 'plan', 'amount', 'currency', 'method', 'reference', 'proof_path'];

    protected $hidden = ['proof_path'];

    protected function casts(): array
    {
        return [
            'reviewed_at' => 'datetime',
            'amount' => 'integer',
        ];
    }

    public function user()
    {
        return $this->belongsTo(User::class);
    }

    public function isPending(): bool
    {
        return $this->status === 'pending';
    }

    /** What the app shows the user about their own payment. */
    public function summary(): array
    {
        return [
            'id' => $this->id,
            'plan' => $this->plan,
            'amount' => $this->amount,
            'method' => $this->method,
            'method_label' => config('billing.manual.labels.'.$this->method, $this->method),
            'reference' => $this->reference,
            'status' => $this->status,
            'note' => $this->note,
            'created_at' => $this->created_at,
        ];
    }
}
