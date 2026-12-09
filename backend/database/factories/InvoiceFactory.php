<?php

namespace Database\Factories;

use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

class InvoiceFactory extends Factory
{
    public function definition(): array
    {
        $total = fake()->randomFloat(2, 100, 5000);

        return [
            'user_id' => User::factory(),
            'number' => 'INV-'.fake()->unique()->numerify('####'),
            'status' => 'draft',
            'subtotal' => $total,
            'total' => $total,
            'issue_date' => today(),
            'due_date' => today()->addDays(14),
        ];
    }
}
