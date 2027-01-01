<?php

use App\Http\Controllers\Api\AnnotationController;
use App\Http\Controllers\Api\ApprovalController;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\ClientController;
use App\Http\Controllers\Api\ClientUserController;
use App\Http\Controllers\Api\CommentController;
use App\Http\Controllers\Api\DashboardController;
use App\Http\Controllers\Api\DesignController;
use App\Http\Controllers\Api\HealthController;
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

Route::prefix('v1')->group(function () {
    // Health check
    Route::get('health', HealthController::class);

    // Signed private design file download (signature-verified)
    Route::get('designs/files/{file}/download', [DesignController::class, 'download'])
        ->name('designs.files.download');

    // Public auth routes
    Route::prefix('auth')->group(function () {
        Route::post('register',          [AuthController::class, 'register'])->middleware('throttle:10,1');
        Route::post('login',             [AuthController::class, 'login'])->middleware('throttle:10,1');
        Route::post('forgot-password',   [AuthController::class, 'forgotPassword'])->middleware('throttle:5,1');
        Route::post('reset-password',    [AuthController::class, 'resetPassword'])->middleware('throttle:5,1');
        Route::post('accept-invitation', [UserController::class, 'acceptInvitation'])->middleware('throttle:10,1');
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

    // Clients
    Route::apiResource('clients', ClientController::class)->except(['destroy']);
    Route::post('clients/{client}/deactivate',             [ClientController::class, 'deactivate']);
    Route::get('clients/{client}/projects',                [ClientController::class, 'projects']);
    Route::get('clients/{client}/approval-summary',        [ClientController::class, 'approvalSummary']);
    Route::get('clients/{client}/users',                   [ClientUserController::class, 'index']);
    Route::post('clients/{client}/users/invite',           [ClientUserController::class, 'invite']);
    Route::post('clients/{client}/users/resend-invite',    [ClientUserController::class, 'resendInvitation']);
    Route::patch('clients/{client}/users/{user}/role',     [ClientUserController::class, 'updateRole']);
    Route::post('clients/{client}/users/{user}/deactivate',[ClientUserController::class, 'deactivate']);

    // Projects
    Route::apiResource('projects', ProjectController::class)->except(['destroy']);
    Route::post('projects/{project}/archive',               [ProjectController::class, 'archive']);
    Route::post('projects/{project}/members',               [ProjectController::class, 'assignMember']);
    Route::delete('projects/{project}/members/{user}',      [ProjectController::class, 'removeMember']);
    Route::get('projects/{project}/files',                  [ProjectController::class, 'files']);
    Route::post('projects/{project}/files',                 [ProjectController::class, 'storeFile']);
    Route::get('projects/{project}/progress-summary',       [ProjectController::class, 'progressSummary']);

    // Designs
    Route::post('designs',                                      [DesignController::class, 'store']);
    Route::post('designs/bulk',                                 [DesignController::class, 'bulkStore']);
    Route::get('designs/files/{file}/signed-url',               [DesignController::class, 'signedDownloadUrl']);
    Route::get('designs/{design}',                              [DesignController::class, 'show']);
    Route::post('designs/{design}/submit-internal',             [ApprovalController::class, 'submitInternal']);
    Route::post('designs/{design}/submit-client',               [ApprovalController::class, 'submitClient']);
    Route::post('designs/{design}/approve',                     [ApprovalController::class, 'approve']);
    Route::post('designs/{design}/request-changes',             [ApprovalController::class, 'requestChanges']);
    Route::post('designs/{design}/reject',                      [ApprovalController::class, 'reject']);
    Route::get('designs/{design}/approval-history',             [ApprovalController::class, 'history']);
    Route::get('approvals/pending',                             [ApprovalController::class, 'pending']);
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

    // Profile
    Route::get('profile',   [UserController::class, 'profile']);
    Route::patch('profile', [UserController::class, 'updateProfile']);

    // Users (admin only)
    Route::get('users',                        [UserController::class, 'index']);
    Route::patch('users/{user}',               [UserController::class, 'update']);
    Route::post('users/{user}/activate',       [UserController::class, 'activate']);
    Route::post('users/{user}/deactivate',     [UserController::class, 'deactivate']);
    Route::post('users/invite',                [UserController::class, 'invite']);
});
});
