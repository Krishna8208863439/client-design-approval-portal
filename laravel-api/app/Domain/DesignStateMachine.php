<?php

namespace App\Domain;

use App\Models\User;
use InvalidArgumentException;

class DesignStateMachine
{
    public const DRAFT = 'DRAFT';
    public const SUBMITTED_INTERNAL_REVIEW = 'SUBMITTED_INTERNAL_REVIEW';
    public const PENDING_CLIENT_APPROVAL = 'PENDING_CLIENT_APPROVAL';
    public const CHANGES_REQUESTED = 'CHANGES_REQUESTED';
    public const REVISION_IN_PROGRESS = 'REVISION_IN_PROGRESS';
    public const RESUBMITTED = 'RESUBMITTED';
    public const APPROVED = 'APPROVED';
    public const REJECTED = 'REJECTED';
    public const ARCHIVED = 'ARCHIVED';

    /**
     * @var array<string, array<string, array<int, string>>>
     * Map: from_status => [ to_status => [allowed_roles] ]
     */
    public const TRANSITIONS = [
        self::DRAFT => [
            self::SUBMITTED_INTERNAL_REVIEW => ['ADMIN', 'DESIGNER'],
            self::PENDING_CLIENT_APPROVAL   => ['ADMIN', 'DESIGNER'],
            self::ARCHIVED                  => ['ADMIN', 'DESIGNER'],
        ],
        self::SUBMITTED_INTERNAL_REVIEW => [
            self::PENDING_CLIENT_APPROVAL => ['ADMIN', 'DESIGNER'],
            self::CHANGES_REQUESTED       => ['ADMIN', 'DESIGNER'],
            self::ARCHIVED                => ['ADMIN'],
        ],
        self::PENDING_CLIENT_APPROVAL => [
            self::APPROVED          => ['ADMIN', 'CLIENT'],
            self::CHANGES_REQUESTED => ['ADMIN', 'CLIENT'],
            self::REJECTED          => ['ADMIN', 'CLIENT'],
        ],
        self::CHANGES_REQUESTED => [
            self::REVISION_IN_PROGRESS => ['ADMIN', 'DESIGNER'],
            self::RESUBMITTED          => ['ADMIN', 'DESIGNER'],
        ],
        self::REVISION_IN_PROGRESS => [
            self::SUBMITTED_INTERNAL_REVIEW => ['ADMIN', 'DESIGNER'],
            self::RESUBMITTED               => ['ADMIN', 'DESIGNER'],
        ],
        self::RESUBMITTED => [
            self::PENDING_CLIENT_APPROVAL => ['ADMIN', 'DESIGNER'],
            self::APPROVED                => ['ADMIN', 'CLIENT'],
            self::CHANGES_REQUESTED       => ['ADMIN', 'CLIENT'],
            self::REJECTED                => ['ADMIN', 'CLIENT'],
        ],
        self::APPROVED => [
            self::ARCHIVED => ['ADMIN', 'DESIGNER'],
        ],
        self::REJECTED => [
            self::REVISION_IN_PROGRESS => ['ADMIN', 'DESIGNER'],
            self::ARCHIVED             => ['ADMIN', 'DESIGNER'],
        ],
        self::ARCHIVED => [],
    ];

    public static function canTransition(string $from, string $to, User $actor): bool
    {
        $allowedRoles = self::TRANSITIONS[$from][$to] ?? null;
        if (! $allowedRoles) {
            return false;
        }

        return in_array($actor->role, $allowedRoles, true);
    }

    public static function assertTransition(string $from, string $to, User $actor): void
    {
        if (! self::canTransition($from, $to, $actor)) {
            throw new InvalidArgumentException("Transition from {$from} to {$to} is not allowed for role {$actor->role}.");
        }
    }
}
