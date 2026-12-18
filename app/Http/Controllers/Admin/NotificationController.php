<?php

namespace App\Http\Controllers\Admin;

use App\Enums\MembershipStatus;
use App\Enums\Role;
use App\Http\Controllers\Controller;
use App\Models\ActivityLog;
use App\Models\User;
use App\Models\UserNotification;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class NotificationController extends Controller
{
    public function index(): Response
    {
        $members = User::where('role', Role::User)
            ->with(['application:id,user_id,approved_at,member_number,membership_type_id'])
            ->orderBy('name')
            ->get(['id', 'name', 'email', 'membership_status', 'member_number'])
            ->map(function (User $u) {
                $approvedAt = $u->application?->approved_at;

                return [
                    'id' => $u->id,
                    'name' => $u->name,
                    'email' => $u->email,
                    'membership_status' => $u->membership_status->value,
                    'member_number' => $u->member_number ?: $u->application?->member_number,
                    'approved_at' => $approvedAt?->toIso8601String(),
                    'approved_at_formatted' => $approvedAt?->format('d M Y'),
                ];
            });

        $recentNotifications = UserNotification::with([
            'user:id,name,email,member_number',
            'sender:id,name,role',
        ])
            ->latest()
            ->limit(100)
            ->get()
            ->map(fn (UserNotification $n) => [
                'id' => $n->id,
                'type' => $n->type,
                'title' => $n->title,
                'message' => $n->message,
                'action_url' => $n->action_url,
                'read_at' => $n->read_at?->toIso8601String(),
                'created_at' => $n->created_at?->toIso8601String(),
                'created_at_formatted' => $n->created_at?->format('d M Y H:i'),
                'recipient_name' => $n->user?->name ?? '-',
                'recipient_email' => $n->user?->email ?? '-',
                'sender_name' => $n->sender?->name ?? 'Sistem',
            ]);

        return Inertia::render('Admin/Notifications/Index', [
            'members' => $members,
            'recentNotifications' => $recentNotifications,
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'type' => ['required', 'string', Rule::in(['expiry_warning', 'announcement'])],
            'target' => ['required', 'string', Rule::in(['all_users', 'approved_members', 'selected_users'])],
            'user_ids' => ['required_if:target,selected_users', 'array'],
            'user_ids.*' => ['integer', 'exists:users,id'],
            'title' => ['required', 'string', 'max:255'],
            'message' => ['required', 'string', 'max:2000'],
            'action_url' => ['nullable', 'string', 'max:255'],
        ]);

        $actionUrl = trim((string) ($validated['action_url'] ?? ''));
        if ($actionUrl !== '' && (! str_starts_with($actionUrl, '/') || str_starts_with($actionUrl, '//'))) {
            $actionUrl = '';
        }

        $query = User::where('role', Role::User);
        if ($validated['target'] === 'approved_members') {
            $query->where('membership_status', MembershipStatus::Approved);
        } elseif ($validated['target'] === 'selected_users') {
            $query->whereIn('id', $validated['user_ids'] ?? []);
        }

        $recipientIds = $query->pluck('id');
        if ($recipientIds->isEmpty()) {
            return back()->with('error', 'Tidak ada penerima yang cocok dengan target pilihan.');
        }

        $now = now();
        $senderId = $request->user()->id;

        $rows = $recipientIds->map(fn (int $uid) => [
            'user_id' => $uid,
            'sender_id' => $senderId,
            'type' => $validated['type'],
            'title' => $validated['title'],
            'message' => $validated['message'],
            'action_url' => $actionUrl !== '' ? $actionUrl : null,
            'created_at' => $now,
            'updated_at' => $now,
        ])->all();

        DB::table('user_notifications')->insert($rows);

        $count = count($rows);
        ActivityLog::log(
            action: 'send_user_notification',
            subject: "Mengirim notifikasi ({$validated['type']}) \"{$validated['title']}\" kepada {$count} pengguna",
            userId: $senderId,
        );

        return back()->with('success', "Notifikasi berhasil dikirim ke {$count} pengguna.");
    }

    public function destroy(UserNotification $notification): RedirectResponse
    {
        $notification->delete();

        return back()->with('success', 'Notifikasi berhasil dihapus.');
    }
}
