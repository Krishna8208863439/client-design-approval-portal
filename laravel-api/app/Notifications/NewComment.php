<?php

namespace App\Notifications;

use App\Models\Design;
use App\Models\User;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

class NewComment extends Notification implements ShouldQueue
{
    use Queueable;

    public function __construct(
        private Design $design,
        private User   $commenter,
        private string $content,
        private string $baseUrl,
    ) {}

    public function via(object $notifiable): array
    {
        return ['mail'];
    }

    public function toMail(object $notifiable): MailMessage
    {
        return (new MailMessage)
            ->subject("New comment on {$this->design->title}")
            ->greeting("Hi {$notifiable->name},")
            ->line("**{$this->commenter->name}** left a comment on **{$this->design->title}**:")
            ->line("> {$this->content}")
            ->action('View Design', "{$this->baseUrl}/designs/{$this->design->id}");
    }
}
