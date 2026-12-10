// One place for what each plan includes: the landing page, the pricing page,
// the upgrade dialog and Settings all read from here. The API enforces the
// same limits (backend/config/billing.php).

// Prices are in Pakistani rupees for now.
export function formatPrice(amount) {
  return `Rs ${Number(amount).toLocaleString('en-PK')}`;
}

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
    missing: ['Email invoices to clients', 'Automatic overdue reminders', 'Your brand on invoices'],
  },
  {
    id: 'pro',
    name: 'Pro',
    price: 1499,
    tagline: 'For freelancers running their business on it.',
    cta: 'Choose Pro',
    highlight: true,
    features: [
      'Everything in Free',
      'Unlimited clients and projects',
      'Email invoices with the PDF attached',
      'Automatic reminders for overdue invoices',
      'Share pages without Klient branding',
    ],
    missing: ['Your brand on invoices'],
  },
  {
    id: 'business',
    name: 'Business',
    price: 3999,
    tagline: 'For studios that want clients to see their brand.',
    cta: 'Choose Business',
    features: [
      'Everything in Pro',
      'Your business name and colour on invoices',
      'Your brand on client share pages',
      'Payment details printed on every invoice',
      'Priority email support',
    ],
    missing: [],
  },
];

const RANK = { free: 0, pro: 1, business: 2 };

export const planById = (id) => PLANS.find((p) => p.id === id) || PLANS[0];
export const isPaidPlan = (id) => (RANK[id] ?? 0) > 0;
/** True when `target` is a step up from `current`. */
export const isUpgrade = (current, target) => (RANK[target] ?? 0) > (RANK[current] ?? 0);
/** The next plan up, or null on the top plan. */
export const nextPlan = (current) => PLANS.find((p) => isUpgrade(current, p.id))?.id ?? null;

/** What the upgrade dialog lists for each paid plan. */
export const PLAN_HIGHLIGHTS = {
  pro: [
    'Unlimited clients and projects',
    'Email invoices straight to clients',
    'Automatic overdue reminders',
    'Share pages without Klient branding',
  ],
  business: [
    'Everything in Pro',
    'Your business name and colour on invoices',
    'Your brand on client share pages',
    'Payment details on every invoice',
  ],
};
