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
- **Free** (3 clients, 3 projects), **Pro** (Rs 1,499/month, unlimited) and **Business** (Rs 3,999/month) plans, enforced by the API with a `402` that the app answers with an upgrade dialog
- Subscriptions through Safepay's hosted checkout (Pakistan), with an HMAC-SHA512 signed webhook as the only thing that changes a plan; cancelling keeps the plan until the paid period ends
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
- 39 feature tests (billing and webhooks included), Pint code style, ESLint, and GitHub Actions for both apps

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
    API -- "Hosted checkout" --> Safepay["Safepay"]
    Safepay -- "signed webhook" --> API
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
- **No scheduler process.** Serverless has no `schedule:work`, so a secret-protected `/api/cron/daily` route runs the daily jobs and Vercel Cron calls it.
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
cd backend && php artisan test        # 39 feature tests
cd frontend && npm run lint && npm run build
```

## Payments (optional)

Set these on the API to switch on paid plans. Without them the app runs normally and the upgrade button explains that payments are not live yet.

| Variable | Where to find it |
| --- | --- |
| `SAFEPAY_ENV` | `sandbox` while testing, `production` when live |
| `SAFEPAY_PUBLIC_KEY` | Safepay dashboard → Developers → API (`sec_...`) |
| `SAFEPAY_SECRET_KEY` | Same page, the secret key |
| `SAFEPAY_WEBHOOK_SECRET` | Developers → Endpoints → your endpoint `https://<api>/api/safepay/webhook` → shared secret |
| `SAFEPAY_PLAN_PRO` / `SAFEPAY_PLAN_BUSINESS` | Subscriptions → Plans (`plan_...`) |

## License

[MIT](LICENSE) © 2026 Saad Ahmad · [github.com/saad-dev-1](https://github.com/saad-dev-1)
