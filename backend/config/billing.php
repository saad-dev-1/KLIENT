<?php

/*
|--------------------------------------------------------------------------
| Plans and billing
|--------------------------------------------------------------------------
| New accounts get a free trial with every feature (trial_days). After it,
| an account with no plan ("free" below) is read-only until it pays: see
| EnsurePlanIsActive. Pro is for client work, and Business puts the
| freelancer's own brand and payment details on invoices and share pages.
|
| Prices are in Pakistani rupees. A paid plan can be bought only when it
| has a Safepay plan ID (SAFEPAY_PLAN_PRO, SAFEPAY_PLAN_BUSINESS); until
| then the upgrade button explains that payments are not switched on yet.
*/

return [
    // Every new account gets this many days with all features, then needs a plan.
    'trial_days' => (int) env('BILLING_TRIAL_DAYS', 30),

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

    /*
    | Manual payments, while online checkout is not live. The user pays to one
    | of these accounts and sends the transaction ID; the owner gets an email
    | with a link to confirm it, and confirming switches the plan on for a
    | month. Fill in only the accounts you use; an empty one is not shown.
    | Manual payments are on when BILLING_ADMIN_EMAIL and one account are set.
    */
    'manual' => [
        'admin_email' => env('BILLING_ADMIN_EMAIL'),
        // Days after the paid month ends before the account becomes read-only.
        'grace_days' => (int) env('BILLING_MANUAL_GRACE_DAYS', 3),
        // How long the confirm link in the email works.
        'review_link_days' => 7,
        'labels' => [
            'bank' => 'Bank transfer',
            'raast' => 'Raast',
            'jazzcash' => 'JazzCash',
            'easypaisa' => 'Easypaisa',
            'nayapay' => 'NayaPay',
        ],
        // Keyed by method. Only the accounts with a number are kept.
        'accounts' => array_filter([
            'bank' => env('MANUAL_PAY_BANK_IBAN') ? [
                'title' => env('MANUAL_PAY_ACCOUNT_TITLE'),
                'provider' => env('MANUAL_PAY_BANK_NAME'),
                'number' => env('MANUAL_PAY_BANK_IBAN'),
            ] : null,
            'raast' => env('MANUAL_PAY_RAAST_ID') ? [
                'title' => env('MANUAL_PAY_ACCOUNT_TITLE'),
                'provider' => 'Raast ID',
                'number' => env('MANUAL_PAY_RAAST_ID'),
            ] : null,
            'jazzcash' => env('MANUAL_PAY_JAZZCASH') ? [
                'title' => env('MANUAL_PAY_ACCOUNT_TITLE'),
                'provider' => 'JazzCash',
                'number' => env('MANUAL_PAY_JAZZCASH'),
            ] : null,
            'easypaisa' => env('MANUAL_PAY_EASYPAISA') ? [
                'title' => env('MANUAL_PAY_ACCOUNT_TITLE'),
                'provider' => 'Easypaisa',
                'number' => env('MANUAL_PAY_EASYPAISA'),
            ] : null,
            'nayapay' => env('MANUAL_PAY_NAYAPAY') ? [
                'title' => env('MANUAL_PAY_ACCOUNT_TITLE'),
                'provider' => 'NayaPay',
                'number' => env('MANUAL_PAY_NAYAPAY'),
            ] : null,
        ]),
    ],
];
