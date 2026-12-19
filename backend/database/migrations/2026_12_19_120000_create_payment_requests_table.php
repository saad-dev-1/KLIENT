<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // Manual payments (bank transfer, Raast, JazzCash, Easypaisa): the user
        // pays outside Klient and sends the transaction ID; the owner confirms it.
        Schema::create('payment_requests', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->string('plan', 20);
            $table->unsignedInteger('amount');
            $table->string('currency', 3)->default('pkr');
            $table->string('method', 20);
            $table->string('reference', 100);
            $table->string('proof_path')->nullable();
            $table->string('status', 20)->default('pending')->index();
            $table->string('note')->nullable();
            $table->timestamp('reviewed_at')->nullable();
            $table->timestamps();

            // The same transaction cannot pay for two plans.
            $table->unique(['method', 'reference']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('payment_requests');
    }
};
