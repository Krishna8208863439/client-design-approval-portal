<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Client;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

class ClientController extends Controller
{
    private function authorizeAgencyOrClientAccess(Request $request, ?Client $client = null): void
    {
        $user = $request->user();
        if ($user->isAdmin() || $user->isDesigner() || $user->hasPermission('clients.manage')) {
            return;
        }

        if ($client && $client->users()->where('users.id', $user->id)->exists()) {
            return;
        }

        abort(403, 'Forbidden: insufficient client access.');
    }

    public function index(Request $request): JsonResponse
    {
        $user = $request->user();
        $query = Client::query()->withCount(['projects', 'clientUsers']);

        if (! ($user->isAdmin() || $user->isDesigner() || $user->hasPermission('clients.manage'))) {
            $query->whereHas('users', fn ($q) => $q->where('users.id', $user->id));
        }

        if ($search = $request->string('search')->trim()->toString()) {
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                  ->orWhere('company_email', 'like', "%{$search}%")
                  ->orWhere('slug', 'like', "%{$search}%");
            });
        }

        if ($status = $request->string('status')->trim()->toString()) {
            $query->where('status', strtoupper($status));
        }

        $perPage = min(max((int) $request->input('per_page', 15), 1), 100);

        return ApiResponse::success($query->latest()->paginate($perPage));
    }

    public function store(Request $request): JsonResponse
    {
        $user = $request->user();
        abort_if(! ($user->isAdmin() || $user->hasPermission('clients.manage')), 403);

        $data = $request->validate([
            'name'          => ['required', 'string', 'min:2', 'max:255'],
            'slug'          => ['nullable', 'string', 'max:255', 'unique:clients,slug'],
            'company_email' => ['nullable', 'email', 'max:255'],
            'phone'         => ['nullable', 'string', 'max:50'],
            'website'       => ['nullable', 'url', 'max:255'],
            'status'        => ['sometimes', Rule::in(['ACTIVE', 'INACTIVE', 'ARCHIVED'])],
            'metadata'      => ['nullable', 'array'],
        ]);

        $data['slug'] = $data['slug'] ?? Str::slug($data['name']) . '-' . Str::lower(Str::random(4));

        $client = Client::create($data);

        return ApiResponse::success($client, 'Client created', 201);
    }

    public function show(Request $request, Client $client): JsonResponse
    {
        $this->authorizeAgencyOrClientAccess($request, $client);

        $client->loadCount(['projects', 'clientUsers']);

        return ApiResponse::success($client);
    }

    public function update(Request $request, Client $client): JsonResponse
    {
        $user = $request->user();
        abort_if(! ($user->isAdmin() || $user->hasPermission('clients.manage')), 403);

        $data = $request->validate([
            'name'          => ['sometimes', 'string', 'min:2', 'max:255'],
            'slug'          => ['sometimes', 'string', 'max:255', Rule::unique('clients', 'slug')->ignore($client->id)],
            'company_email' => ['sometimes', 'nullable', 'email', 'max:255'],
            'phone'         => ['sometimes', 'nullable', 'string', 'max:50'],
            'website'       => ['sometimes', 'nullable', 'url', 'max:255'],
            'status'        => ['sometimes', Rule::in(['ACTIVE', 'INACTIVE', 'ARCHIVED'])],
            'metadata'      => ['sometimes', 'nullable', 'array'],
        ]);

        $client->update($data);

        return ApiResponse::success($client->fresh(), 'Client updated');
    }

    public function deactivate(Request $request, Client $client): JsonResponse
    {
        $user = $request->user();
        abort_if(! ($user->isAdmin() || $user->hasPermission('clients.manage')), 403);

        // Safe deactivation: preserves historical projects, designs, and approvals
        $client->update(['status' => 'ARCHIVED']);

        return ApiResponse::success($client->fresh(), 'Client deactivated');
    }

    public function projects(Request $request, Client $client): JsonResponse
    {
        $this->authorizeAgencyOrClientAccess($request, $client);

        $perPage = min(max((int) $request->input('per_page', 15), 1), 100);

        $projects = $client->projects()
            ->with('designer:id,name,email')
            ->withCount('designs')
            ->latest()
            ->paginate($perPage);

        return ApiResponse::success($projects);
    }

    public function approvalSummary(Request $request, Client $client): JsonResponse
    {
        $this->authorizeAgencyOrClientAccess($request, $client);

        $counts = DB::table('designs')
            ->join('projects', 'projects.id', '=', 'designs.project_id')
            ->where('projects.client_id', $client->id)
            ->selectRaw('designs.status, COUNT(*) as total')
            ->groupBy('designs.status')
            ->pluck('total', 'status');

        return ApiResponse::success([
            'client_id'          => $client->id,
            'total_projects'     => $client->projects()->count(),
            'pending'            => (int) ($counts['PENDING'] ?? 0),
            'approved'           => (int) ($counts['APPROVED'] ?? 0),
            'rejected'           => (int) ($counts['REJECTED'] ?? 0),
            'revision_requested' => (int) ($counts['REVISION_REQUESTED'] ?? 0),
        ]);
    }
}
