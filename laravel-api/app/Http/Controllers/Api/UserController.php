<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\UserResource;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class UserController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        abort_if(! $request->user()->isAdmin(), 403);

        $users = User::withCount([
            'designedProjects as projects_count',
            'clientProjects as client_projects_count',
        ])->latest()->get();

        return response()->json(UserResource::collection($users));
    }

    public function update(Request $request, User $user): JsonResponse
    {
        abort_if(! $request->user()->isAdmin(), 403);

        $data = $request->validate([
            'name' => 'sometimes|string|min:2|max:100',
            'role' => 'sometimes|in:ADMIN,DESIGNER,CLIENT',
        ]);

        $user->update($data);

        return response()->json(new UserResource($user));
    }
}
