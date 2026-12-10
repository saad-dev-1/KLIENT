<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            // Our own id for a checkout in progress, and the plan it is for.
            $table->string('billing_reference', 64)->nullable()->index();
            $table->string('pending_plan', 20)->nullable();
            $table->string('safepay_subscription_id')->nullable()->index();
        });
    }

    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->dropIndex(['billing_reference']);
            $table->dropIndex(['safepay_subscription_id']);
            $table->dropColumn(['billing_reference', 'pending_plan', 'safepay_subscription_id']);
        });
    }
};
