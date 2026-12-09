<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Activity;
use App\Models\Task;
use Carbon\Carbon;
use Illuminate\Http\Request;

class DashboardController extends Controller
{
    public function index(Request $request)
    {
        $user = $request->user();

        $invoices = $user->invoices()
            ->with('client:id,name')
            ->get(['id', 'client_id', 'number', 'status', 'total', 'due_date', 'paid_at', 'created_at']);

        $paid = $invoices->where('status', 'paid');
        $outstanding = $invoices->whereIn('status', ['sent', 'overdue']);
        $overdue = $invoices->where('status', 'overdue');

        // Revenue per month for the last six months, by payment date.
        $chart = collect(range(5, 0))->map(function (int $monthsAgo) use ($paid) {
            $month = Carbon::now()->startOfMonth()->subMonths($monthsAgo);

            return [
                'month' => $month->format('M'),
                'value' => round((float) $paid
                    ->filter(fn ($i) => $i->paid_at && $i->paid_at->isSameMonth($month))
                    ->sum('total'), 2),
            ];
        })->values();

        $thisMonth = $chart->last()['value'];

        // Compare month-to-date with the same days of last month, so early in a
        // month the badge is not comparing a few days against a whole month.
        $now = Carbon::now();
        $lastMonthStart = $now->copy()->startOfMonth()->subMonth();
        $lastMonthToDate = round((float) $paid
            ->filter(fn ($i) => $i->paid_at
                && $i->paid_at->betweenIncluded($lastMonthStart, $lastMonthStart->copy()->addDays($now->day - 1)->endOfDay()->min($lastMonthStart->copy()->endOfMonth())))
            ->sum('total'), 2);
        $change = $lastMonthToDate > 0 ? round(($thisMonth - $lastMonthToDate) / $lastMonthToDate * 100) : null;

        $taskQuery = Task::whereHas('project', fn ($q) => $q->where('user_id', $user->id));

        $upcomingTasks = (clone $taskQuery)
            ->with('project:id,name')
            ->where('status', '!=', 'done')
            ->whereNotNull('due_date')
            ->orderBy('due_date')
            ->take(5)
            ->get(['id', 'project_id', 'title', 'status', 'due_date']);

        $recentProjects = $user->projects()
            ->with('client:id,name')
            ->latest()->latest('id')
            ->take(4)
            ->get(['id', 'client_id', 'name', 'status', 'progress', 'deadline']);

        $recentInvoices = $invoices->sortByDesc('id')->take(5)->values()
            ->map(fn ($i) => [
                'id' => $i->id,
                'number' => $i->number,
                'status' => $i->status,
                'total' => (float) $i->total,
                'due_date' => $i->due_date,
                'client' => $i->client,
            ]);

        return response()->json([
            'stats' => [
                'revenue' => round((float) $paid->sum('total'), 2),
                'revenue_this_month' => $thisMonth,
                'revenue_change' => $change,
                'revenue_chart' => $chart,
                'outstanding' => round((float) $outstanding->sum('total'), 2),
                'outstanding_count' => $outstanding->count(),
                'overdue' => round((float) $overdue->sum('total'), 2),
                'overdue_count' => $overdue->count(),
                'active_projects' => $user->projects()->where('status', 'active')->count(),
                'clients' => $user->clients()->count(),
                'pending_tasks' => (clone $taskQuery)->where('status', '!=', 'done')->count(),
            ],
            'recent_projects' => $recentProjects,
            'recent_invoices' => $recentInvoices,
            'upcoming_tasks' => $upcomingTasks,
            'recent_activities' => Activity::where('user_id', $user->id)
                ->latest()->latest('id')
                ->take(6)
                ->get()
                ->map(fn ($a) => [
                    'id' => $a->id,
                    'type' => $a->type,
                    'action' => $a->action,
                    'description' => $a->description,
                    'time_ago' => $a->created_at->diffForHumans(),
                ]),
            // Getting-started checklist for new accounts
            'onboarding' => [
                'client' => $user->clients()->exists(),
                'project' => $user->projects()->exists(),
                'invoice' => $invoices->isNotEmpty(),
                'shared' => $user->projects()->where('is_public', true)->exists(),
            ],
        ]);
    }
}
