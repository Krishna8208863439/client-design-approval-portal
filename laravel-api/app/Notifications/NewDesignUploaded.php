<?php

namespace App\Notifications;

use App\Models\Design;
use App\Models\Project;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

class NewDesignUploaded extends Notification implements ShouldQueue
{
    use Queueable;

    public function __construct(
        private Design  $design,
        private Project $project,
        private string  $baseUrl,
    ) {}

    public function via(object $notifiable): array
    {
        return ['mail'];
    }

    public function toMail(object $notifiable): MailMessage
    {
        return (new MailMessage)
            ->subject("New Design Available: {$this->design->title}")
            ->greeting("Hi {$notifiable->name},")
            ->line("A new design **{$this->design->title}** has been uploaded to project **{$this->project->name}**.")
            ->action('View Design', "{$this->baseUrl}/designs/{$this->design->id}")
            ->line('Please review and provide your feedback.');
    }
}
