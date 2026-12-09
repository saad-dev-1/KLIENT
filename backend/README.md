# Klient: backend

Laravel API for Klient — a client portal for freelancers to manage invoices, projects, and clients in one place.

## What's inside

- Auth with Sanctum: register, login, password reset, expiring tokens, and a one-click demo account
- Every client, project, task and invoice is checked against its owner through policies
- Invoices with line items, discount and tax, PDF export, and email to the client with the PDF attached
- Invoices are marked overdue every day by the scheduler; paid invoices are locked against edits
- Projects calculate their progress from their tasks; tasks can be reordered across a Kanban board
- Client totals: billed, paid and outstanding
- Dashboard endpoint with six months of revenue, overdue totals, upcoming tasks and an onboarding checklist
- File attachments (local disk or S3), downloaded only by the owner or through a valid share link
- Public share links where clients approve a project or request changes; feedback becomes a notification
- Activity feed and notifications
- Rate limits on login, password reset, public pages and email sending
- Multi-currency (USD, PKR, EUR, GBP, AED, INR)
- Feature tests and a GitHub Actions workflow running Pint and the test suite

## Tech stack

- Laravel 12
- MySQL
- Laravel Sanctum
- barryvdh/laravel-dompdf for PDFs
- Deployed on Vercel with the `vercel-php` runtime and Neon Postgres

## Getting started

You'll need PHP 8.2+, Composer, and MySQL installed.

    git clone https://github.com/saad-dev-1/Klient.git
    cd Klient/backend
    composer install
    cp .env.example .env
    php artisan key:generate

Set up your database in `.env`, then:

    php artisan migrate
    php artisan db:seed     # optional: creates the demo workspace
    php artisan serve

The API runs at `http://localhost:8000`.

## Environment setup

The important ones:

    APP_URL=http://localhost:8000
    FRONTEND_URL=http://localhost:5173

    DB_CONNECTION=mysql
    DB_HOST=127.0.0.1
    DB_PORT=3306
    DB_DATABASE=klient
    DB_USERNAME=root
    DB_PASSWORD=

    MAIL_MAILER=smtp
    MAIL_HOST=smtp.gmail.com
    MAIL_PORT=587
    MAIL_USERNAME=
    MAIL_PASSWORD=
    MAIL_ENCRYPTION=tls

`FRONTEND_URL` is used for password reset links and CORS, so make sure it matches where your frontend is running.

Optional settings:

| Variable | Default | What it does |
| --- | --- | --- |
| `DEMO_ENABLED` | `false` | Turns on `POST /api/demo`, which logs visitors into a sample workspace |
| `DEMO_EMAIL` | `demo@klient.app` | Email of the demo user; its profile and password cannot be changed |
| `SANCTUM_EXPIRATION` | `10080` | Minutes before a login token expires (7 days) |
| `ATTACHMENTS_DISK` | `local` | Set to `s3` to keep uploads in S3 (needs `league/flysystem-aws-s3-v3` and the `AWS_*` variables) |

When the demo is on, invoices "sent" from the demo account are marked as sent but no email goes out.

## Email setup

Password resets need a mailer. I use Gmail SMTP with an app password. Generate one from your Google Account → Security → App Passwords, then drop the 16-character password into `MAIL_PASSWORD`.

For local testing, you can also set `MAIL_MAILER=log` and the reset link will end up in `storage/logs/laravel.log`.

## Scheduler

Three jobs run on the scheduler (see `routes/console.php`):

- `invoices:mark-overdue` every day at 00:10
- `sanctum:prune-expired` to clean up expired tokens
- `demo:reset` at 03:00, only when the demo is enabled

On Vercel there is no long-running process, so `vercel.json` asks Vercel Cron to call `GET /api/cron/daily` once a day. That route runs the same three jobs and only answers requests that carry `Authorization: Bearer <CRON_SECRET>`.

On a normal server, add this cron entry instead:

    * * * * * cd /path-to-project && php artisan schedule:run >> /dev/null 2>&1

## API routes

Everything lives under `/api`. Public routes handle registration, login, and password reset. Protected routes use Sanctum bearer tokens.

You can see the full list with:

    php artisan route:list

## Tests

The feature tests run on an in-memory SQLite database, so no MySQL is needed:

    php artisan test
    ./vendor/bin/pint --test

They cover auth, the demo account, ownership checks between users, invoice totals and locking, the dashboard, share links and file access.

## Deploying to Vercel

The API runs as one PHP serverless function. `api/index.php` hands every request to Laravel, and `vercel.json` picks the `vercel-php` runtime, routes all paths to it and schedules the daily cron. On Vercel only `/tmp` is writable, so `bootstrap/app.php` moves Laravel's storage there when the `VERCEL` variable is set.

1. Import the repository in Vercel and set **Root Directory** to `backend`.
2. Add a Postgres database (Vercel → Storage → Neon). It gives you a connection string.
3. Set the environment variables:

| Variable | Value |
| --- | --- |
| `APP_KEY` | output of `php artisan key:generate --show` |
| `APP_URL` | the API's Vercel URL |
| `FRONTEND_URL` | the frontend's Vercel URL |
| `DB_CONNECTION` / `DB_URL` | `pgsql` / the Neon connection string |
| `CRON_SECRET` | any long random string |
| `DEMO_ENABLED` | `true` to offer the demo account |
| `MAIL_*` | your SMTP settings, or `MAIL_MAILER=log` |

4. Run the migrations once against the database from your machine:

        DB_CONNECTION=pgsql DB_URL="<connection string>" php artisan migrate --force --seed

Uploaded files live in `/tmp` on Vercel, so they do not survive a cold start. For lasting uploads set `ATTACHMENTS_DISK=s3`.

## Project layout

    app/Http/Controllers/Api   — API controllers
    app/Models                 — Eloquent models
    app/Policies               — Ownership rules
    app/Observers              — Activity log and project progress
    app/Mail                   — Invoice email
    app/Console/Commands       — Scheduled commands
    database/seeders           — Demo workspace
    tests/Feature              — Feature tests
    database/migrations        — Schema
    routes/api.php             — API routes
    resources/views            — PDF templates

## Author

Saad Ahmad
[github.com/saad-dev-1](https://github.com/saad-dev-1)
