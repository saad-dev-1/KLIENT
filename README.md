<div align="center">

<img src="frontend/public/logo.svg" alt="Klient logo" width="64" height="64" />

# Klient

**The client portal for freelancers.** Clients, projects, tasks and invoices in one place, plus a link your client can open to follow the work. No account needed.

[![Frontend](https://github.com/saad-dev-1/Klient/actions/workflows/frontend.yml/badge.svg)](https://github.com/saad-dev-1/Klient/actions/workflows/frontend.yml)
[![Backend](https://github.com/saad-dev-1/Klient/actions/workflows/backend.yml/badge.svg)](https://github.com/saad-dev-1/Klient/actions/workflows/backend.yml)
![React](https://img.shields.io/badge/React-19-61dafb?logo=react&logoColor=white)
![Laravel](https://img.shields.io/badge/Laravel-12-ff2d20?logo=laravel&logoColor=white)
![License](https://img.shields.io/badge/license-MIT-blue)

### [**Live demo → klient-app.vercel.app**](https://klient-app.vercel.app)

Press **"Try the demo — no sign-up"** on the login page to open a workspace full of sample data. It resets every night.

</div>

![A 20-second tour of Klient: dashboard, search, invoices, sending an invoice, the Kanban board, a project, the client view and dark mode](docs/klient-demo.gif)

<sub>Dashboard → <kbd>Ctrl</kbd>+<kbd>K</kbd> search → invoices → send by email → Kanban board → project → what the client sees → dark mode</sub>

## Why I built it

Freelancers keep client work in a mix of spreadsheets, chat threads and invoice tools, and clients keep asking "how far along is it?". Klient puts the work in one place and gives each project a public link. The client sees live progress and files, then approves the work or asks for changes, all without signing up.

## Features

**For the freelancer**
- **Dashboard**: six months of revenue, outstanding and overdue totals, upcoming tasks, an activity feed and an onboarding checklist
- **Clients**: billed, paid and outstanding totals per client, notes, and CSV export
- **Projects**: progress updates itself as tasks are completed; deadlines and status
- **Tasks**: a list view or a drag-and-drop Kanban board, with keyboard moves
- **Invoices**: line items, discount and tax, PDF download, email to the client with the PDF attached, and automatic overdue status. Paid invoices are locked.
- **Command palette** (`Ctrl/⌘ + K`) to jump to any client, project or invoice
- Six currencies, dark mode, and a layout that works down to phone width; dialogs become bottom sheets on phones
- Keyboard friendly: focus stays inside dialogs, <kbd>Esc</kbd> closes them, skeleton screens while data loads

**Plans and billing**
- **30-day free trial** for every new account, with every feature on. After it, an account without a plan is read-only (it can open and download everything, but not save changes) until it pays for **Pro** (Rs 1,499/month) or **Business** (Rs 3,999/month). The API enforces this with a `402` that the app answers with an upgrade dialog. Paying during the trial starts the paid month when the trial ends
- **Payments right now: manual (Easypaisa / NayaPay / bank).** The user pays into one of the accounts shown in the upgrade dialog and sends the transaction ID (and an optional screenshot). The owner gets an email with a signed link, checks the statement and confirms, either from that link or from the **Payments** page in the app (only the `BILLING_ADMIN_EMAIL` account sees it, with pending / approved / rejected filters, the screenshot, and a confirm step before approving). Confirming switches the plan on for one month. The user gets an email either way (confirmed, or rejected with the owner's note). Paying again adds a month on top. Nothing renews by itself: users get an email and an in-app notice 2–3 days before their month ends, and an unpaid month makes the account read-only after a few days' grace
- **Pakistan only for now.** Plans are priced and paid in **PKR** through Easypaisa and NayaPay, so for now only users with a Pakistani wallet can buy a plan. International card payments come with Safepay later. This is only about paying for Klient: users still invoice their own clients in any of six currencies
- **Safepay checkout (built in, switched off for now):** subscriptions through Safepay's hosted checkout, with an HMAC-SHA512 signed webhook as the only thing that changes a plan; cancelling keeps the plan until the paid period ends. It turns on once the Safepay keys and plan IDs are set with `SAFEPAY_ENV=production`, and then takes over from manual payments. Sandbox keys never open checkout for real users while manual payments are set up
- Pro extras: emailing invoices, weekly reminders for overdue invoices, and share pages without Klient branding
- Business extras: your business name, brand colour and payment details on invoice PDFs and share pages

**For the client**
- A public project page with progress, tasks and files
- **Approve** the project or **request changes**; the freelancer gets a notification

**Under the hood**
- Ownership checks through Laravel policies on every resource
- Rate limits on login, password reset, public pages and email sending
- Login tokens that expire, and file downloads only for the owner or through a valid share link
- A one-click demo workspace that resets every night
- 85 feature tests (billing, webhooks and manual payments included), Pint code style, ESLint, and GitHub Actions for both apps

**Marketing site**
- Landing page with a product tour of real screenshots and scroll-reveal animation that respects reduced motion
- Pricing page with a plan comparison and FAQ, plus About, Contact, Privacy, Terms, Refund and Security pages

| Dashboard | Kanban board |
| --- | --- |
| ![Dashboard](docs/screenshots/dashboard.png) | ![Kanban board](docs/screenshots/tasks-board.png) |

| Invoice | New invoice, with live totals |
| --- | --- |
| ![Invoice detail](docs/screenshots/invoice-detail.png) | ![New invoice dialog](docs/screenshots/new-invoice-dialog.png) |

| Client's shared view | Dark mode | Mobile |
| --- | --- | --- |
| ![Public share page](docs/screenshots/public-share.png) | ![Dark mode](docs/screenshots/dashboard-dark.png) | ![Mobile](docs/screenshots/mobile-dashboard.png) |

## Tech stack

| | |
| --- | --- |
| **Frontend** | React 19, React Router 7, Vite, Tailwind CSS, Axios, lucide-react |
| **Backend** | Laravel 12, Sanctum token auth, DomPDF, MySQL or PostgreSQL |
| **Testing** | PHPUnit feature tests on in-memory SQLite, Laravel Pint, ESLint |
| **Hosting** | Vercel for both apps (the API runs on the `vercel-php` runtime), Neon Postgres, Vercel Cron |

## Architecture

```mermaid
flowchart LR
    Browser["React app<br/>klient-app.vercel.app"] -- "REST + Bearer token" --> API["Laravel API<br/>klient-api.vercel.app"]
    Client["Client's browser<br/>/p/:token"] -- "public share link" --> API
    API --> DB[("Neon Postgres")]
    API -- "Hosted checkout (when live)" --> Safepay["Safepay"]
    Safepay -- "signed webhook" --> API
    API -- "payment to check (signed link)" --> Owner["Owner's email"]
    Cron["Vercel Cron<br/>daily"] -- "/api/cron/daily" --> API
```

```mermaid
erDiagram
    USER ||--o{ CLIENT : has
    USER ||--o{ PROJECT : has
    USER ||--o{ INVOICE : sends
    CLIENT ||--o{ PROJECT : "work for"
    CLIENT ||--o{ INVOICE : "billed to"
    PROJECT ||--o{ TASK : contains
    PROJECT ||--o{ ATTACHMENT : stores
    INVOICE ||--o{ INVOICE_ITEM : lists
```

### Problems I solved on the way

- **The API path disappeared on Vercel.** Laravel works out its base path from `SCRIPT_NAME`. With the entry file in `api/`, every `/api/...` route lost its prefix and returned 404, so `api/index.php` sets `SCRIPT_NAME` to `/index.php` before booting Laravel.
- **Random 500s from the database cache.** Neon's pooled connection (PgBouncer in transaction mode) broke the rate limiter's cache transactions with `25P02 current transaction is aborted`. Switching to the direct connection fixed it.
- **Slow requests.** The function ran in Mumbai while the database was in Virginia; pinning the function to `iad1` cut every query's round trip.
- **No release step for migrations.** Vercel cannot run `php artisan migrate` on deploy, so on Vercel the first request of a new instance runs pending migrations (under a Postgres advisory lock) and leaves a flag in `/tmp`. Set `AUTO_MIGRATE=false` to turn this off.
- **A broken APP_KEY failed quietly.** A key pasted from coloured terminal output began with an ANSI code, and Laravel only said "Unsupported cipher" on some requests. The app now refuses to boot with a clear message when APP_KEY has control characters or is not `base64:` plus a 32-byte key (artisan commands still run, so `key:generate` can fix it).
- **No scheduler process.** Serverless has no `schedule:work`, so a secret-protected `/api/cron/daily` route runs the daily jobs and Vercel Cron calls it.
- **Payments without a gateway.** Online gateways in Pakistan need an NTN before they go live, so Klient also takes manual payments. Nothing in the app trusts the user's word: a payment only switches a plan on after the owner confirms it from a signed, expiring link, the review page only shows the payment (confirming is a separate POST, so email link scanners cannot confirm it), and the same transaction ID cannot be used twice.
- **Trusting payments.** The browser returning from Checkout proves nothing, so only Safepay's webhook, checked with an HMAC-SHA512 signature, can switch a plan on. Each checkout carries our own reference so the webhook can find the right user.

## Repository layout

```
Klient/
├── frontend/   React app (Vite)              → see frontend/README.md
├── backend/    Laravel REST API              → see backend/README.md
├── docs/       Screenshots
└── .github/    CI for both apps
```

The two apps are separate projects that talk over a REST API under `/api`, authenticated with Sanctum bearer tokens.

## Run it locally

You need PHP 8.2+, Composer, Node 20+, and MySQL (or use SQLite).

```bash
git clone https://github.com/saad-dev-1/Klient.git
cd Klient

# 1. API on http://127.0.0.1:8000
cd backend
composer install
cp .env.example .env
php artisan key:generate
php artisan migrate --seed      # --seed creates the demo workspace
php artisan serve

# 2. Web app on http://localhost:5173 (in a second terminal)
cd frontend
npm install
echo "VITE_API_URL=http://127.0.0.1:8000/api" > .env
npm run dev
```

Set `DEMO_ENABLED=true` in `backend/.env` to show the "Try the demo" button. It signs in as `demo@klient.app`.

## Tests

```bash
cd backend && php artisan test        # 59 feature tests
cd frontend && npm run lint && npm run build
```

## Payments (optional)

Klient has two ways to take payments. Without either, the app runs normally and the upgrade button explains that payments are not live yet.

**Currently live: manual payments (Easypaisa / NayaPay / bank), in PKR, for users in Pakistan.** Online checkout through Safepay needs an NTN for live payments, so for now users pay by transfer and the owner confirms each payment from an email. Set these on the API; an account left empty is not shown.

| Variable | What it is |
| --- | --- |
| `BILLING_ADMIN_EMAIL` | Where "payment to check" emails go (needs working mail settings). This account also gets the Payments page in the app |
| `MANUAL_PAY_ACCOUNT_TITLE` | Name on your accounts, shown to the payer (optional) |
| `MANUAL_PAY_EASYPAISA` | Easypaisa account number |
| `MANUAL_PAY_NAYAPAY` | NayaPay account number |
| `MANUAL_PAY_JAZZCASH` | JazzCash account number |
| `MANUAL_PAY_RAAST_ID` | Raast ID |
| `MANUAL_PAY_BANK_NAME` / `MANUAL_PAY_BANK_IBAN` | Bank name and IBAN |
| `BILLING_MANUAL_GRACE_DAYS` | Days after a paid month ends before the account becomes read-only (default 3) |
| `BILLING_TRIAL_DAYS` | Length of the free trial for new accounts (default 30) |
| `APP_DISPLAY_TIMEZONE` | Zone for times on the review page, emails and the Payments page (default `Asia/Karachi`); times are still stored in UTC |

The `payment_requests` table comes from a migration. On Vercel it runs by itself after the deploy; elsewhere run `php artisan migrate`.

**Later: Safepay checkout.** Already built and tested. Once these are set and `SAFEPAY_ENV` is `production`, the upgrade button opens Safepay's checkout instead of the manual steps; plans paid manually keep running until their month ends.

| Variable | Where to find it |
| --- | --- |
| `SAFEPAY_ENV` | `sandbox` while testing, `production` when live |
| `SAFEPAY_PUBLIC_KEY` | Safepay dashboard → Developers → API (`sec_...`) |
| `SAFEPAY_SECRET_KEY` | Same page, the secret key |
| `SAFEPAY_WEBHOOK_SECRET` | Developers → Endpoints → your endpoint `https://<api>/api/safepay/webhook` → shared secret |
| `SAFEPAY_PLAN_PRO` / `SAFEPAY_PLAN_BUSINESS` | Subscriptions → Plans (`plan_...`) |

## File storage

Project attachments and payment screenshots go to the disk named by `ATTACHMENTS_DISK` (default `local`). On Vercel only `/tmp` is writable and it is wiped, so production uses **Cloudflare R2** (S3-compatible, private bucket). The `r2` disk has its own variable names, so it never clashes with `AWS_*` variables that hosting integrations add:

| Variable | Value |
| --- | --- |
| `ATTACHMENTS_DISK` | `r2` |
| `R2_ACCESS_KEY_ID` / `R2_SECRET_ACCESS_KEY` | An R2 API token with Object Read & Write on the bucket |
| `R2_BUCKET` | The bucket name, e.g. `klient-files` |
| `R2_ENDPOINT` | `https://<account-id>.r2.cloudflarestorage.com` |

To test the connection, run `php artisan storage:check` (writes, reads and deletes one small file and prints the exact error), or, where there is no shell (Vercel), open `GET /api/admin/storage-check` signed in as the `BILLING_ADMIN_EMAIL` account. If storage fails, uploads return `503` and no attachment or payment row is saved. The check also counts the files under `attachments/` and `payment-proofs/`, and the owner's Payments page has buttons for both this check and **Send test email** (one email to `BILLING_ADMIN_EMAIL`, showing the mailer's own error with the password removed).

Plain AWS S3 works too: set `ATTACHMENTS_DISK=s3` and the usual `AWS_*` variables. Files are always served through the API (owner, share link or signed link), never from a public bucket URL.

## License

[MIT](LICENSE) © 2026 Saad Ahmad · [github.com/saad-dev-1](https://github.com/saad-dev-1)
