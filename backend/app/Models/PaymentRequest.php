<?php

namespace App\Models;

use Carbon\CarbonInterface;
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

    /** The given time as it is shown to people (config app.display_timezone). */
    public static function local(?CarbonInterface $time): ?CarbonInterface
    {
        return $time?->copy()->timezone(config('app.display_timezone'));
    }

    /** What the owner sees on the Payments page. */
    public function adminSummary(): array
    {
        return $this->summary() + [
            'currency' => $this->currency,
            'reviewed_at' => $this->reviewed_at,
            'has_proof' => (bool) $this->proof_path,
            'user' => $this->user ? [
                'id' => $this->user->id,
                'name' => $this->user->name,
                'email' => $this->user->email,
                'plan' => $this->user->plan,
            ] : null,
        ];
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
