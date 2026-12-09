// One place for what each plan includes: the landing page, the pricing page,
// the upgrade dialog and Settings all read from here. The API enforces the
// same limits (backend/config/billing.php).

export const PRO_PRICE = 12;

export const PLANS = [
  {
    id: 'free',
    name: 'Free',
    price: 0,
    tagline: 'For trying Klient with real work.',
    cta: 'Start free',
    features: [
      'Up to 3 clients',
      'Up to 3 projects',
      'Unlimited tasks and invoices',
      'PDF invoices in 6 currencies',
      'Client share pages with feedback',
    ],
    missing: ['Email invoices to clients', 'Automatic overdue reminders', 'Your brand on share pages'],
  },
  {
    id: 'pro',
    name: 'Pro',
    price: PRO_PRICE,
    tagline: 'For freelancers running their business on it.',
    cta: 'Upgrade to Pro',
    highlight: true,
    features: [
      'Unlimited clients and projects',
      'Email invoices with the PDF attached',
      'Automatic reminders for overdue invoices',
      'Share pages without Klient branding',
      'Everything in Free',
      'Cancel any time from Settings',
    ],
    missing: [],
  },
];

export const PRO_HIGHLIGHTS = [
  'Unlimited clients and projects',
  'Email invoices straight to clients',
  'Automatic overdue reminders',
  'Share pages without Klient branding',
];
