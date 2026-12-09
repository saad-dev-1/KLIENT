<?php

/*
|--------------------------------------------------------------------------
| Plans and billing
|--------------------------------------------------------------------------
| Klient has two plans. Free is enough to try the app with real work; Pro
| removes the limits. Payments go through Stripe Checkout and the Stripe
| customer portal, so no card details ever touch this server.
|
| Until STRIPE_SECRET and STRIPE_PRICE_PRO are set, the upgrade button
| explains that payments are not switched on yet.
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
            ],
        ],
        'pro' => [
            'name' => 'Pro',
            'price' => (int) env('BILLING_PRO_PRICE', 12),
            'limits' => [
                'clients' => null,
                'projects' => null,
            ],
            'features' => [
                'send_invoices' => true,
                'invoice_reminders' => true,
                'remove_branding' => true,
            ],
        ],
    ],

    'currency' => 'usd',

    'stripe' => [
        'secret' => env('STRIPE_SECRET'),
        'webhook_secret' => env('STRIPE_WEBHOOK_SECRET'),
        'price_pro' => env('STRIPE_PRICE_PRO'),
        // How old a webhook signature may be before it is refused.
        'tolerance' => 300,
    ],
];
