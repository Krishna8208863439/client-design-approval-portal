<?php

namespace App\Notifications;

use App\Models\Design;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

class DesignStatusChanged extends Notification implements ShouldQueue
{
    use Queueable;

    private static array $labels = [
        'APPROVED'           => 'Approved ✅',
        'REJECTED'           => 'Rejected ❌',
        'REVISION_REQUESTED' => 'Revision Requested 🔄',
    ];

    public function __construct(
        private Design $design,
        private string $status,
        private string $baseUrl,
    ) {}

    public function via(object $notifiable): array
    {
        return ['mail'];
    }

    public function toMail(object $notifiable): MailMessage
    {
        $label = self::$labels[$this->status] ?? $this->status;

        return (new MailMessage)
            ->subject("Design {$label}: {$this->design->title}")
            ->greeting("Hi {$notifiable->name},")
            ->line("Your design **{$this->design->title}** has been updated to: **{$label}**.")
            ->action('View Design', "{$this->baseUrl}/designs/{$this->design->id}");
    }
}
