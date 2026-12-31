<?php

namespace App\Services;

use App\Models\PortalNotification;
use App\Models\User;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

class NotificationService
{
    /**
     * Persist a notification row and push it to the Node.js Socket.IO relay.
     */
    public function send(
        User   $recipient,
        string $title,
        string $message,
        string $type,
        ?string $link = null
    ): PortalNotification {
        $notification = PortalNotification::create([
            'user_id'    => $recipient->id,
            'title'      => $title,
            'message'    => $message,
            'type'       => $type,
            'read'       => false,
            'link'       => $link,
            'created_at' => now(),
        ]);

        $this->pushToSocket($recipient->id, $notification);

        return $notification;
    }

    /**
     * Fire-and-forget POST to the Node.js relay.
     * Failure is logged but never bubbles up — the notification is already persisted.
     */
    private function pushToSocket(int|string $userId, PortalNotification $notification): void
    {
        $url    = config('services.node.notify_url');
        $secret = config('services.node.internal_secret');

        if (empty($url) || empty($secret)) {
            return; // Socket relay not configured — polling still works
        }

        try {
            Http::withHeaders(['X-Internal-Secret' => $secret])
                ->timeout(2)
                ->post($url, [
                    'userId'  => (string) $userId,
                    'title'   => $notification->title,
                    'message' => $notification->message,
                    'type'    => $notification->type,
                    'link'    => $notification->link,
                ]);
        } catch (\Throwable $e) {
            Log::warning('Socket relay push failed', [
                'error'  => $e->getMessage(),
                'userId' => $userId,
            ]);
        }
    }
}
