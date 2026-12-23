<?php

namespace App\Services;

use App\Enums\Role;
use App\Models\User;
use App\Models\UserNotification;
use Illuminate\Mail\Mailable;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Mail;

class NotificationService
{
    /**
     * Kirim notifikasi web ke seluruh Admin dan Superadmin.
     */
    public function notifyAdmins(
        string $type,
        string $title,
        string $message,
        ?string $actionUrl = null,
        ?int $senderId = null,
    ): void {
        $adminIds = User::query()
            ->whereIn('role', [Role::Admin->value, Role::Superadmin->value])
            ->pluck('id');

        if ($adminIds->isEmpty()) {
            return;
        }

        $now = now();
        $rows = $adminIds->map(fn (int $adminId) => [
            'user_id' => $adminId,
            'sender_id' => $senderId,
            'type' => $type,
            'title' => $title,
            'message' => $message,
            'action_url' => $actionUrl,
            'created_at' => $now,
            'updated_at' => $now,
        ])->all();

        foreach (array_chunk($rows, 500) as $chunk) {
            DB::table('user_notifications')->insert($chunk);
        }
    }

    /**
     * Kirim notifikasi web ke satu pengguna tertentu.
     */
    public function notifyUser(
        User $user,
        string $type,
        string $title,
        string $message,
        ?string $actionUrl = null,
        ?int $senderId = null,
    ): UserNotification {
        return UserNotification::create([
            'user_id' => $user->id,
            'sender_id' => $senderId,
            'type' => $type,
            'title' => $title,
            'message' => $message,
            'action_url' => $actionUrl,
        ]);
    }

    /**
     * Kirim email secara aman agar kegagalan SMTP tidak menggagalkan transaksi utama.
     */
    public function sendEmailSafe(string|User $recipient, Mailable $mailable): void
    {
        $email = $recipient instanceof User ? $recipient->email : $recipient;
        if (! $email) {
            return;
        }

        try {
            Mail::to($email)->send($mailable);
        } catch (\Throwable $e) {
            report($e);
        }
    }
}
