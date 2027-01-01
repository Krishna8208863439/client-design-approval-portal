<?php

namespace App\Http\Controllers\Api;

use App\Domain\DesignStateMachine;
use App\Http\Controllers\Controller;
use App\Models\ApprovalHistory;
use App\Models\ApprovalRequest;
use App\Models\Design;
use App\Models\DesignVersion;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use InvalidArgumentException;

class ApprovalController extends Controller
{
    private function transition(
        Request $request,
        Design $design,
        string $toStatus,
        ?string $comment = null,
        ?int $versionId = null
    ): JsonResponse {
        $fromStatus = $design->status;

        try {
            DesignStateMachine::assertTransition($fromStatus, $toStatus, $request->user());
        } catch (InvalidArgumentException $e) {
            return ApiResponse::error($e->getMessage(), 422);
        }

        $targetVersionId = $versionId ?? DesignVersion::where('design_id', $design->id)
            ->orderByDesc('version_number')
            ->value('id');

        $approvalRequest = DB::transaction(function () use ($request, $design, $fromStatus, $toStatus, $comment, $targetVersionId) {
            $approvalRequest = ApprovalRequest::firstOrCreate(
                ['design_id' => $design->id, 'design_version_id' => $targetVersionId],
                [
                    'requested_by' => $request->user()->id,
                    'status'       => 'PENDING',
                ]
            );

            $mappedRequestStatus = match ($toStatus) {
                DesignStateMachine::APPROVED          => 'APPROVED',
                DesignStateMachine::REJECTED          => 'REJECTED',
                DesignStateMachine::CHANGES_REQUESTED => 'REVISION_REQUESTED',
                default                               => 'PENDING',
            };

            $approvalRequest->update([
                'status'     => $mappedRequestStatus,
                'decided_at' => in_array($mappedRequestStatus, ['APPROVED', 'REJECTED', 'REVISION_REQUESTED'], true) ? now() : null,
            ]);

            $design->update(['status' => $toStatus]);

            ApprovalHistory::create([
                'approval_request_id' => $approvalRequest->id,
                'actor_id'            => $request->user()->id,
                'from_status'         => $fromStatus,
                'to_status'           => $toStatus,
                'comment'             => $comment,
            ]);

            return $approvalRequest->fresh();
        });

        return ApiResponse::success([
            'design_id'         => $design->id,
            'status'            => $design->fresh()->status,
            'design_version_id' => $targetVersionId,
            'approval_request'  => $approvalRequest,
        ], "Transitioned to {$toStatus}");
    }

    public function submitInternal(Request $request, Design $design): JsonResponse
    {
        return $this->transition($request, $design, DesignStateMachine::SUBMITTED_INTERNAL_REVIEW, $request->input('comment'));
    }

    public function submitClient(Request $request, Design $design): JsonResponse
    {
        return $this->transition($request, $design, DesignStateMachine::PENDING_CLIENT_APPROVAL, $request->input('comment'));
    }

    public function approve(Request $request, Design $design): JsonResponse
    {
        $data = $request->validate([
            'design_version_id' => ['nullable', 'exists:design_versions,id'],
            'comment'           => ['nullable', 'string', 'max:2000'],
        ]);

        return $this->transition(
            $request,
            $design,
            DesignStateMachine::APPROVED,
            $data['comment'] ?? null,
            $data['design_version_id'] ?? null
        );
    }

    public function requestChanges(Request $request, Design $design): JsonResponse
    {
        $data = $request->validate([
            'design_version_id' => ['nullable', 'exists:design_versions,id'],
            'comment'           => ['required', 'string', 'min:3', 'max:2000'],
        ]);

        return $this->transition(
            $request,
            $design,
            DesignStateMachine::CHANGES_REQUESTED,
            $data['comment'],
            $data['design_version_id'] ?? null
        );
    }

    public function reject(Request $request, Design $design): JsonResponse
    {
        $data = $request->validate([
            'design_version_id' => ['nullable', 'exists:design_versions,id'],
            'comment'           => ['required', 'string', 'min:3', 'max:2000'],
        ]);

        return $this->transition(
            $request,
            $design,
            DesignStateMachine::REJECTED,
            $data['comment'],
            $data['design_version_id'] ?? null
        );
    }

    public function history(Request $request, Design $design): JsonResponse
    {
        $perPage = min(max((int) $request->input('per_page', 15), 1), 100);

        $history = ApprovalHistory::query()
            ->whereHas('approvalRequest', fn ($q) => $q->where('design_id', $design->id))
            ->with(['actor:id,name,email', 'approvalRequest:id,design_version_id,status'])
            ->orderByDesc('created_at')
            ->paginate($perPage);

        return ApiResponse::success($history);
    }

    public function pending(Request $request): JsonResponse
    {
        $perPage = min(max((int) $request->input('per_page', 15), 1), 100);
        $user = $request->user();

        $query = ApprovalRequest::query()
            ->pending()
            ->with(['design:id,title,design_code,status,project_id', 'version:id,version_number,label']);

        if (! $user->isAdmin()) {
            $query->where('assigned_to', $user->id);
        }

        return ApiResponse::success($query->orderBy('due_at')->paginate($perPage));
    }
}
