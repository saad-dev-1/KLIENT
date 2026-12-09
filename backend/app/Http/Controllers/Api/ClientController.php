<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Client;
use Illuminate\Http\Request;

class ClientController extends Controller
{
    public function index(Request $request)
    {
        $clients = $request->user()
            ->clients()
            ->withCount('projects')
            ->withSum(['invoices as paid_total' => fn ($q) => $q->where('status', 'paid')], 'total')
            ->latest()->latest('id')
            ->get();

        return response()->json($clients);
    }

    public function store(Request $request)
    {
        if ($request->user()->hasReachedLimit('clients')) {
            return $this->planLimitResponse(
                'The Free plan includes '.$request->user()->limitFor('clients').' clients. Upgrade to Pro for unlimited clients.',
                'clients'
            );
        }

        $client = $request->user()->clients()->create($this->validated($request));

        return response()->json($client, 201);
    }

    public function show(Client $client)
    {
        $this->authorize('view', $client);

        $client->load([
            'projects' => fn ($q) => $q->latest()->latest('id'),
            'invoices' => fn ($q) => $q->orderByDesc('issue_date')->latest('id')->select('id', 'client_id', 'number', 'status', 'total', 'issue_date', 'due_date'),
        ]);

        $client->setAttribute('stats', [
            'billed' => (float) $client->invoices->sum('total'),
            'paid' => (float) $client->invoices->where('status', 'paid')->sum('total'),
            'outstanding' => (float) $client->invoices->whereIn('status', ['sent', 'overdue'])->sum('total'),
        ]);

        return response()->json($client);
    }

    public function update(Request $request, Client $client)
    {
        $this->authorize('update', $client);

        $client->update($this->validated($request));

        return response()->json($client);
    }

    public function destroy(Client $client)
    {
        $this->authorize('delete', $client);

        $client->delete();

        return response()->json(['message' => 'Client deleted.']);
    }

    private function validated(Request $request): array
    {
        return $request->validate([
            'name' => 'required|string|max:255',
            'email' => 'nullable|email|max:255',
            'phone' => 'nullable|string|max:50',
            'company' => 'nullable|string|max:255',
            'notes' => 'nullable|string|max:5000',
        ]);
    }
}
