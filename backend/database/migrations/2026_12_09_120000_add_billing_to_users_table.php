<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->string('plan', 20)->default('free')->after('currency');
            $table->string('plan_status', 30)->nullable()->after('plan');
            $table->timestamp('plan_renews_at')->nullable()->after('plan_status');
            $table->string('stripe_customer_id')->nullable()->index()->after('plan_renews_at');
            $table->string('stripe_subscription_id')->nullable()->after('stripe_customer_id');
        });

        Schema::table('invoices', function (Blueprint $table) {
            $table->timestamp('reminded_at')->nullable();
        });
    }

    public function down(): void
    {
        Schema::table('invoices', function (Blueprint $table) {
            $table->dropColumn('reminded_at');
        });

        Schema::table('users', function (Blueprint $table) {
            $table->dropIndex(['stripe_customer_id']);
            $table->dropColumn(['plan', 'plan_status', 'plan_renews_at', 'stripe_customer_id', 'stripe_subscription_id']);
        });
    }
};
