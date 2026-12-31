<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Design;
use App\Models\Project;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class DashboardController extends Controller
{
    public function stats(Request $request): JsonResponse
    {
        $user = $request->user();

        if ($user->isAdmin()) {
            return response()->json([
                'total_projects' => Project::count(),
                'total_designs'  => Design::count(),
                'total_users'    => User::count(),
                'pending_designs' => Design::where('status', 'PENDING')->count(),
            ]);
        }

        if ($user->isDesigner()) {
            $projectIds = Project::where('designer_id', $user->id)->pluck('id');
            return response()->json([
                'total_projects'   => $projectIds->count(),
                'total_designs'    => Design::whereIn('project_id', $projectIds)->count(),
                'pending_designs'  => Design::whereIn('project_id', $projectIds)->where('status', 'PENDING')->count(),
                'approved_designs' => Design::whereIn('project_id', $projectIds)->where('status', 'APPROVED')->count(),
            ]);
        }

        // CLIENT
        $projectIds = $user->clientProjects()->pluck('projects.id');
        return response()->json([
            'total_projects'   => $projectIds->count(),
            'total_designs'    => Design::whereIn('project_id', $projectIds)->count(),
            'pending_designs'  => Design::whereIn('project_id', $projectIds)->where('status', 'PENDING')->count(),
            'approved_designs' => Design::whereIn('project_id', $projectIds)->where('status', 'APPROVED')->count(),
        ]);
    }
}
