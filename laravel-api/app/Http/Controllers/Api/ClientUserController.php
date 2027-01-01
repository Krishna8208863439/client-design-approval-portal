<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Client;
use App\Models\ClientUser;
use App\Models\Role;
use App\Models\User;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

class ClientUserController extends Controller
{
    private function authorizeClientManagement(Request $request, Client $client): void
    {
        $user = $request->user();
        if ($user->isAdmin() || $user->hasPermission('clients.manage')) {
            return;
        }

        $isClientOwner = ClientUser::where('client_id', $client->id)
            ->where('user_id', $user->id)
            ->where('role', 'OWNER')
            ->exists();

        abort_if(! $isClientOwner, 403, 'Forbidden: cannot manage users for this client.');
    }

    public function index(Request $request, Client $client): JsonResponse
    {
        $this->authorizeClientManagement($request, $client);

        $members = $client->clientUsers()
            ->with('user:id,name,email,is_active')
            ->latest()
            ->get();

        return ApiResponse::success($members);
    }

    public function invite(Request $request, Client $client): JsonResponse
    {
        $this->authorizeClientManagement($request, $client);

        $data = $request->validate([
            'email' => ['required', 'email', 'unique:users,email'],
            'role'  => ['required', Rule::in(['OWNER', 'REVIEWER', 'VIEWER'])],
        ]);

        $roleSlug = $data['role'] === 'OWNER' ? 'client_admin' : 'client_reviewer';
        $role = Role::where('slug', $roleSlug)->first();
        $token = Str::random(64);

        DB::table('user_invitations')->insert([
            'email'      => $data['email'],
            'token'      => hash('sha256', $token),
            'role_id'    => $role?->id,
            'client_id'  => $client->id,
            'invited_by' => $request->user()->id,
            'expires_at' => now()->addDays(7),
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        return ApiResponse::success([
            'client_id'  => $client->id,
            'email'      => $data['email'],
            'role'       => $data['role'],
            'expires_at' => now()->addDays(7)->toIso8601String(),
        ], 'Client user invited', 201);
    }

    public function updateRole(Request $request, Client $client, User $user): JsonResponse
    {
        $this->authorizeClientManagement($request, $client);

        $data = $request->validate([
            'role' => ['required', Rule::in(['OWNER', 'REVIEWER', 'VIEWER'])],
        ]);

        $clientUser = ClientUser::where('client_id', $client->id)
            ->where('user_id', $user->id)
            ->firstOrFail();

        $clientUser->update(['role' => $data['role']]);

        return ApiResponse::success($clientUser->fresh('user:id,name,email'), 'Client user role updated');
    }

    public function deactivate(Request $request, Client $client, User $user): JsonResponse
    {
        $this->authorizeClientManagement($request, $client);

        $exists = ClientUser::where('client_id', $client->id)
            ->where('user_id', $user->id)
            ->exists();

        abort_if(! $exists, 404, 'User does not belong to this client.');

        $user->update(['is_active' => false]);
        $user->tokens()->delete();

        return ApiResponse::success(null, 'Client user deactivated');
    }

    public function resendInvitation(Request $request, Client $client): JsonResponse
    {
        $this->authorizeClientManagement($request, $client);

        $data = $request->validate([
            'email' => ['required', 'email'],
        ]);

        $invitation = DB::table('user_invitations')
            ->where('client_id', $client->id)
            ->where('email', $data['email'])
            ->whereNull('accepted_at')
            ->first();

        abort_if(! $invitation, 404, 'Pending invitation not found for this client.');

        $newToken = Str::random(64);
        DB::table('user_invitations')
            ->where('id', $invitation->id)
            ->update([
                'token'      => hash('sha256', $newToken),
                'expires_at' => now()->addDays(7),
                'updated_at' => now(),
            ]);

        return ApiResponse::success([
            'email'      => $data['email'],
            'expires_at' => now()->addDays(7)->toIso8601String(),
        ], 'Invitation resent');
    }
}
