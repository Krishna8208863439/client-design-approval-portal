<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\UserResource;
use App\Models\ClientUser;
use App\Models\Role;
use App\Models\User;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

class UserController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        abort_if(! $request->user()->isAdmin(), 403);

        $users = User::withCount([
            'designedProjects as projects_count',
            'clientProjects as client_projects_count',
        ])->latest()->get();

        return ApiResponse::success(UserResource::collection($users));
    }

    public function update(Request $request, User $user): JsonResponse
    {
        abort_if(! $request->user()->isAdmin(), 403);

        $data = $request->validate([
            'name'      => 'sometimes|string|min:2|max:100',
            'role'      => 'sometimes|in:ADMIN,DESIGNER,CLIENT',
            'is_active' => 'sometimes|boolean',
        ]);

        $user->update($data);

        return ApiResponse::success(new UserResource($user), 'User updated');
    }

    public function profile(Request $request): JsonResponse
    {
        return ApiResponse::success(new UserResource($request->user()->load('roles')));
    }

    public function updateProfile(Request $request): JsonResponse
    {
        // Explicitly disallow role or is_active self-modification
        $data = $request->validate([
            'name'  => 'sometimes|string|min:2|max:100',
            'image' => 'sometimes|nullable|url|max:255',
        ]);

        $request->user()->update($data);

        return ApiResponse::success(new UserResource($request->user()), 'Profile updated');
    }

    public function activate(Request $request, User $user): JsonResponse
    {
        abort_if(! $request->user()->isAdmin(), 403);

        $user->update(['is_active' => true]);

        return ApiResponse::success(new UserResource($user), 'User activated');
    }

    public function deactivate(Request $request, User $user): JsonResponse
    {
        abort_if(! $request->user()->isAdmin(), 403);
        abort_if($request->user()->id === $user->id, 422, 'Cannot deactivate your own account.');

        $user->update(['is_active' => false]);
        $user->tokens()->delete();

        return ApiResponse::success(new UserResource($user), 'User deactivated');
    }

    public function invite(Request $request): JsonResponse
    {
        abort_if(! $request->user()->hasPermission('users.invite'), 403);

        $data = $request->validate([
            'email'     => ['required', 'email', 'unique:users,email'],
            'role_slug' => ['required', 'exists:roles,slug'],
            'client_id' => ['nullable', 'exists:clients,id'],
        ]);

        $role = Role::where('slug', $data['role_slug'])->firstOrFail();
        $token = Str::random(64);

        DB::table('user_invitations')->insert([
            'email'      => $data['email'],
            'token'      => hash('sha256', $token),
            'role_id'    => $role->id,
            'client_id'  => $data['client_id'] ?? null,
            'invited_by' => $request->user()->id,
            'expires_at' => now()->addDays(7),
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        return ApiResponse::success([
            'email'      => $data['email'],
            'expires_at' => now()->addDays(7)->toIso8601String(),
        ], 'Invitation sent', 201);
    }

    public function acceptInvitation(Request $request): JsonResponse
    {
        $data = $request->validate([
            'token'    => ['required', 'string'],
            'name'     => ['required', 'string', 'min:2', 'max:100'],
            'password' => ['required', 'string', 'min:8', 'confirmed'],
        ]);

        $invitation = DB::table('user_invitations')
            ->where('token', hash('sha256', $data['token']))
            ->whereNull('accepted_at')
            ->where('expires_at', '>', now())
            ->first();

        if (! $invitation) {
            return ApiResponse::error('Invalid or expired invitation token.', 422);
        }

        $user = DB::transaction(function () use ($invitation, $data) {
            $user = User::create([
                'name'      => $data['name'],
                'email'     => $invitation->email,
                'password'  => Hash::make($data['password']),
                'role'      => 'CLIENT',
                'is_active' => true,
            ]);

            if ($invitation->role_id) {
                $user->roles()->attach($invitation->role_id);
            }

            if ($invitation->client_id) {
                ClientUser::create([
                    'client_id' => $invitation->client_id,
                    'user_id'   => $user->id,
                    'role'      => 'REVIEWER',
                ]);
            }

            DB::table('user_invitations')
                ->where('id', $invitation->id)
                ->update(['accepted_at' => now(), 'updated_at' => now()]);

            return $user;
        });

        $token = $user->createToken('api')->plainTextToken;

        return ApiResponse::success([
            'user'  => new UserResource($user->load('roles')),
            'token' => $token,
        ], 'Invitation accepted', 201);
    }
}
