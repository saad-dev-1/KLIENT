<?php

/*
|--------------------------------------------------------------------------
| Plans and billing
|--------------------------------------------------------------------------
| Three plans. Free is enough to try the app with real work, Pro removes the
| limits, and Business puts the freelancer's own brand and payment details
| on invoices and share pages.
|
| Prices are shown in Pakistani rupees for now. A paid plan can be bought
| only when the payment provider has a price for it (STRIPE_PRICE_PRO,
| STRIPE_PRICE_BUSINESS); until then the upgrade button explains that
| payments are not switched on yet.
*/

return [
    'plans' => [
        'free' => [
            'name' => 'Free',
            'price' => 0,
            'limits' => [
                'clients' => 3,
                'projects' => 3,
            ],
            'features' => [
                'send_invoices' => false,
                'invoice_reminders' => false,
                'remove_branding' => false,
                'custom_branding' => false,
            ],
        ],
        'pro' => [
            'name' => 'Pro',
            'price' => (int) env('BILLING_PRO_PRICE', 1499),
            'limits' => [
                'clients' => null,
                'projects' => null,
            ],
            'features' => [
                'send_invoices' => true,
                'invoice_reminders' => true,
                'remove_branding' => true,
                'custom_branding' => false,
            ],
        ],
        'business' => [
            'name' => 'Business',
            'price' => (int) env('BILLING_BUSINESS_PRICE', 3999),
            'limits' => [
                'clients' => null,
                'projects' => null,
            ],
            'features' => [
                'send_invoices' => true,
                'invoice_reminders' => true,
                'remove_branding' => true,
                'custom_branding' => true,
            ],
        ],
    ],

    // Plans in the order they rank: a user can only move up this list at checkout.
    'order' => ['free', 'pro', 'business'],

    'currency' => env('BILLING_CURRENCY', 'pkr'),

    'stripe' => [
        'secret' => env('STRIPE_SECRET'),
        'webhook_secret' => env('STRIPE_WEBHOOK_SECRET'),
        'prices' => [
            'pro' => env('STRIPE_PRICE_PRO'),
            'business' => env('STRIPE_PRICE_BUSINESS'),
        ],
        // How old a webhook signature may be before it is refused.
        'tolerance' => 300,
    ],
];
