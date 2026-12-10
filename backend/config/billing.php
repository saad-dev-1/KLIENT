<?php

/*
|--------------------------------------------------------------------------
| Plans and billing
|--------------------------------------------------------------------------
| Three plans. Free is enough to try the app with real work, Pro removes the
| limits, and Business puts the freelancer's own brand and payment details
| on invoices and share pages.
|
| Prices are in Pakistani rupees. A paid plan can be bought only when it
| has a Safepay plan ID (SAFEPAY_PLAN_PRO, SAFEPAY_PLAN_BUSINESS); until
| then the upgrade button explains that payments are not switched on yet.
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

    /*
    | Safepay (Pakistan) runs the subscriptions: hosted checkout for a plan,
    | and a signed webhook that is the only thing allowed to change a plan.
    | SAFEPAY_ENV is "sandbox" while testing and "production" when live.
    */
    'safepay' => [
        'env' => env('SAFEPAY_ENV', 'sandbox'),
        'public_key' => env('SAFEPAY_PUBLIC_KEY'),
        'secret' => env('SAFEPAY_SECRET_KEY'),
        'webhook_secret' => env('SAFEPAY_WEBHOOK_SECRET'),
        // Klient plan => Safepay plan ID (plan_...). The one place plans are mapped.
        'plans' => [
            'pro' => env('SAFEPAY_PLAN_PRO'),
            'business' => env('SAFEPAY_PLAN_BUSINESS'),
        ],
        'checkout_path' => env('SAFEPAY_CHECKOUT_PATH', '/checkout/subscribe'),
    ],
];
