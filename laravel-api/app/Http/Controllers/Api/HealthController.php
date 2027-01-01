<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;
use Throwable;

class HealthController extends Controller
{
    public function __invoke(): JsonResponse
    {
        $dbStatus = 'connected';
        try {
            DB::connection()->getPdo();
        } catch (Throwable $e) {
            $dbStatus = 'disconnected';
        }

        return ApiResponse::success([
            'status'    => $dbStatus === 'connected' ? 'ok' : 'degraded',
            'version'   => 'v1',
            'database'  => $dbStatus,
            'timestamp' => now()->toIso8601String(),
        ], 'API health check');
    }
}
