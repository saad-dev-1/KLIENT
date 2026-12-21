<?php

namespace Database\Seeders;

use App\Models\Activity;
use App\Models\Invoice;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

/**
 * Sample data for the one-click demo account: a freelance designer and
 * developer with a handful of clients, projects at different stages, and
 * six months of invoices so the dashboard has something real to show.
 */
class DemoSeeder extends Seeder
{
    public function run(): void
    {
        if (! User::where('email', config('app.demo_email'))->exists()) {
            self::createDemoUser();
        }
    }

    public static function createDemoUser(): User
    {
        return DB::transaction(function () {
            $user = User::create([
                'name' => 'Alex Morgan',
                'email' => config('app.demo_email'),
                // Nobody signs in with this; the demo button issues a token.
                'password' => Str::random(40),
                'currency' => 'USD',
            ]);

            // The demo shows everything Klient can do, so it is on Business.
            $user->forceFill([
                'email_verified_at' => now(),
                'plan' => 'business',
                'plan_status' => 'active',
                'business_name' => 'Morgan Studio',
                'brand_color' => '#4F46E5',
                'payment_details' => "Bank transfer: Morgan Studio, IBAN GB00 DEMO 0000 0000 0000 00\nPlease use the invoice number as the reference.",
            ])->save();

            $clients = collect([
                ['name' => 'Sarah Chen', 'company' => 'Brightleaf Studio', 'email' => 'sarah@brightleaf.example', 'phone' => '+1 415 555 0142', 'notes' => 'Prefers async updates by email. Invoices go to accounts@.'],
                ['name' => 'Omar Siddiqui', 'company' => 'Northwind Logistics', 'email' => 'omar@northwind.example', 'phone' => '+44 20 7946 0958', 'notes' => 'Monthly retainer for dashboard maintenance.'],
                ['name' => 'Lena Fischer', 'company' => 'Fischer & Co. Bakery', 'email' => 'lena@fischerbakery.example', 'phone' => '+49 30 901820', 'notes' => null],
                ['name' => 'David Okafor', 'company' => 'Pulse Fitness', 'email' => 'david@pulsefit.example', 'phone' => '+1 312 555 0187', 'notes' => 'Launch planned for next quarter.'],
                ['name' => 'Mia Rossi', 'company' => 'Verde Architects', 'email' => 'mia@verde.example', 'phone' => null, 'notes' => 'Referred by Sarah Chen.'],
            ])->map(fn ($c) => $user->clients()->create($c));

            $projects = [
                [
                    'client' => 0, 'name' => 'Brand refresh & website', 'status' => 'active', 'deadline' => 18, 'public' => true,
                    'description' => 'New visual identity and a five-page marketing site built with React.',
                    'tasks' => [
                        ['Moodboard and direction', 'done'], ['Logo concepts', 'done'], ['Final logo files', 'done'],
                        ['Homepage design', 'done'], ['Inner page designs', 'doing'], ['Build homepage', 'doing'],
                        ['Build inner pages', 'todo'], ['Launch and handover', 'todo'],
                    ],
                ],
                [
                    'client' => 1, 'name' => 'Fleet tracking dashboard', 'status' => 'active', 'deadline' => 35, 'public' => false,
                    'description' => 'Internal dashboard showing live vehicle positions and delivery times.',
                    'tasks' => [
                        ['Requirements workshop', 'done'], ['Data model', 'done'], ['Map view', 'doing'],
                        ['Delivery time report', 'todo'], ['Role-based access', 'todo'],
                    ],
                ],
                [
                    'client' => 2, 'name' => 'Online ordering site', 'status' => 'completed', 'deadline' => -20, 'public' => false,
                    'description' => 'Pre-order cakes and pastries online with pickup times.',
                    'tasks' => [
                        ['Menu and pricing pages', 'done'], ['Order form', 'done'], ['Stripe checkout', 'done'], ['Staff order view', 'done'],
                    ],
                ],
                [
                    'client' => 3, 'name' => 'Fitness app landing page', 'status' => 'on_hold', 'deadline' => 60, 'public' => false,
                    'description' => 'Waiting on final app screenshots from the client.',
                    'tasks' => [
                        ['Wireframe', 'done'], ['Copywriting', 'doing'], ['Design', 'todo'],
                    ],
                ],
                [
                    'client' => 4, 'name' => 'Portfolio site for Verde', 'status' => 'active', 'deadline' => 9, 'public' => false,
                    'description' => 'Image-led portfolio with a simple CMS for new projects.',
                    'tasks' => [
                        ['Content audit', 'done'], ['Gallery layout', 'doing'], ['CMS setup', 'todo'], ['SEO basics', 'todo'],
                    ],
                ],
            ];

            foreach ($projects as $p) {
                $project = $user->projects()->create([
                    'client_id' => $clients[$p['client']]->id,
                    'name' => $p['name'],
                    'description' => $p['description'],
                    'status' => $p['status'],
                    'deadline' => now()->addDays($p['deadline']),
                    'is_public' => $p['public'],
                    'share_token' => $p['public'] ? Str::random(40) : null,
                ]);

                foreach ($p['tasks'] as $i => [$title, $status]) {
                    $project->tasks()->create([
                        'title' => $title,
                        'status' => $status,
                        'order' => $i,
                        'due_date' => $status === 'done' ? null : now()->addDays($i * 3 + 2),
                    ]);
                }
            }

            // Six months of invoices: [client, months ago, status, items]
            $invoices = [
                [2, 5, 'paid', [['Online ordering site - deposit', 1, 1200]]],
                [1, 5, 'paid', [['Dashboard maintenance', 10, 65]]],
                [2, 4, 'paid', [['Online ordering site - final', 1, 1800]]],
                [1, 4, 'paid', [['Dashboard maintenance', 12, 65]]],
                [0, 3, 'paid', [['Brand discovery workshop', 1, 900], ['Moodboard', 1, 450]]],
                [1, 3, 'paid', [['Dashboard maintenance', 8, 65]]],
                [0, 2, 'paid', [['Logo design', 1, 2400]]],
                [3, 2, 'paid', [['Landing page wireframe', 1, 600]]],
                [1, 1, 'paid', [['Fleet dashboard - phase 1', 1, 3200]]],
                [4, 1, 'overdue', [['Portfolio site - deposit', 1, 1500]]],
                [0, 0, 'paid', [['Homepage design', 1, 1600], ['Revisions', 4, 75]]],
                [1, 0, 'sent', [['Fleet dashboard - phase 2', 1, 2800], ['Hosting setup', 1, 150]]],
                [3, 0, 'draft', [['Copywriting', 6, 80]]],
            ];

            foreach ($invoices as $n => [$client, $monthsAgo, $status, $items]) {
                $issued = Carbon::now()->subMonths($monthsAgo)->startOfMonth()->addDays(4);
                if ($issued->isFuture()) {
                    $issued = today();
                }
                $due = $status === 'overdue' ? today()->subDays(6) : $issued->copy()->addDays(14);
                $rows = array_map(fn ($i) => ['description' => $i[0], 'quantity' => $i[1], 'rate' => $i[2]], $items);
                $taxRate = $client === 1 ? 5 : 0;

                $invoice = $user->invoices()->create([
                    'client_id' => $clients[$client]->id,
                    'number' => 'INV-'.str_pad((string) ($n + 1), 4, '0', STR_PAD_LEFT),
                    'status' => $status,
                    'issue_date' => $issued,
                    'due_date' => $due,
                    'sent_at' => $status === 'draft' ? null : $issued,
                    'paid_at' => $status === 'paid' ? min($issued->copy()->addDays(9), now()) : null,
                    'notes' => 'Payment by bank transfer. Thank you!',
                    ...Invoice::calculateTotals($rows, 0, $taxRate),
                ]);

                foreach ($rows as $row) {
                    $invoice->items()->create([...$row, 'amount' => $row['quantity'] * $row['rate']]);
                }
            }

            $brand = $user->projects()->where('is_public', true)->first();
            $brand->update([
                'client_approved' => true,
                'client_feedback' => 'Love the new logo! Can we try the homepage hero with a warmer photo?',
                'client_feedback_at' => now()->subDay(),
            ]);

            // Everything above was created in the same second. Spread the
            // dates out so lists sort the way they would in real use.
            foreach ($user->invoices()->get() as $invoice) {
                $invoice->timestamps = false;
                $invoice->forceFill(['created_at' => $invoice->issue_date, 'updated_at' => $invoice->issue_date])->saveQuietly();
            }
            foreach ($user->projects()->orderBy('id')->get() as $i => $project) {
                $project->timestamps = false;
                $project->forceFill(['created_at' => now()->subWeeks(10 - $i * 2)])->saveQuietly();
            }

            // A believable activity feed instead of one "created" row per record.
            Activity::where('user_id', $user->id)->delete();
            $feed = [
                [5, 'invoice', 'created', 'Invoice INV-0013 was created'],
                [40, 'task', 'completed', 'Task "Content audit" was completed'],
                [180, 'feedback', 'approved', 'Sarah Chen approved "Brand refresh & website"'],
                [60 * 26, 'invoice', 'paid', 'Invoice INV-0011 was paid'],
                [60 * 30, 'invoice', 'sent', 'Invoice INV-0012 was sent to the client'],
                [60 * 72, 'invoice', 'overdue', 'Invoice INV-0010 is now overdue'],
                [60 * 96, 'task', 'completed', 'Task "Homepage design" was completed'],
                [60 * 24 * 20, 'project', 'completed', 'Project "Online ordering site" was marked completed'],
            ];
            foreach ($feed as [$minutesAgo, $type, $action, $description]) {
                $activity = new Activity(compact('type', 'action', 'description'));
                $activity->user_id = $user->id;
                $activity->created_at = $activity->updated_at = now()->subMinutes($minutesAgo);
                // The two newest are unread, so the bell shows a dot.
                $activity->read_at = $minutesAgo > 60 ? now() : null;
                $activity->save();
            }

            return $user;
        });
    }
}
