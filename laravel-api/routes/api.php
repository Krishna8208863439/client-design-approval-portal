<?php

use App\Http\Controllers\Api\AnnotationController;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\CommentController;
use App\Http\Controllers\Api\DashboardController;
use App\Http\Controllers\Api\DesignController;
use App\Http\Controllers\Api\NotificationController;
use App\Http\Controllers\Api\ProjectController;
use App\Http\Controllers\Api\RevisionController;
use App\Http\Controllers\Api\UserController;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| API Routes
|--------------------------------------------------------------------------
*/

// Public auth routes
Route::prefix('auth')->group(function () {
    Route::post('register', [AuthController::class, 'register']);
    Route::post('login',    [AuthController::class, 'login']);
});

// Protected routes — require Sanctum token
Route::middleware('auth:sanctum')->group(function () {

    // Auth
    Route::prefix('auth')->group(function () {
        Route::post('logout', [AuthController::class, 'logout']);
        Route::get('me',      [AuthController::class, 'me']);
    });

    // Dashboard stats
    Route::get('dashboard/stats', [DashboardController::class, 'stats']);

    // Projects
    Route::apiResource('projects', ProjectController::class);
    Route::post('projects/{project}/clients',          [ProjectController::class, 'addClient']);
    Route::delete('projects/{project}/clients/{user}', [ProjectController::class, 'removeClient']);

    // Designs
    Route::post('designs',                                      [DesignController::class, 'store']);
    Route::get('designs/{design}',                              [DesignController::class, 'show']);
    Route::delete('designs/{design}',                           [DesignController::class, 'destroy']);
    Route::patch('designs/{design}/status',                     [DesignController::class, 'updateStatus']);
    Route::post('designs/{design}/comments',                    [CommentController::class, 'store']);
    Route::post('designs/{design}/revision',                    [RevisionController::class, 'store']);
    // Annotations
    Route::get('designs/{design}/annotations',                  [AnnotationController::class, 'index']);
    Route::post('designs/{design}/annotations',                 [AnnotationController::class, 'store']);
    Route::patch('designs/{design}/annotations/{annotation}',   [AnnotationController::class, 'update']);
    Route::delete('designs/{design}/annotations/{annotation}',  [AnnotationController::class, 'destroy']);

    // Notifications
    Route::get('notifications',           [NotificationController::class, 'index']);
    Route::patch('notifications/read-all', [NotificationController::class, 'markAllRead']);

    // Users (admin only)
    Route::get('users',         [UserController::class, 'index']);
    Route::patch('users/{user}', [UserController::class, 'update']);
});
