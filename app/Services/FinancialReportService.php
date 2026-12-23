<?php

namespace App\Services;

use App\Enums\FinancialReportAccessStatus;
use App\Enums\FinancialReportType;
use App\Enums\Role;
use App\Mail\FinancialReportAccessRequestedMail;
use App\Mail\FinancialReportAccessReviewedMail;
use App\Models\ActivityLog;
use App\Models\FinancialReport;
use App\Models\FinancialReportAccessRequest;
use App\Models\User;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\URL;
use Illuminate\Support\Str;
use Symfony\Component\HttpFoundation\StreamedResponse;

class FinancialReportService
{
    /**
     * Data laporan keuangan publik (ringkas terbuka, detail hanya jika diizinkan Policy).
     *
     * @return array<string, mixed>
     */
    public function publicPayload(?User $user, string $locale): array
    {
        $canDownloadSummary = $user !== null && ($user->isStaff() || $user->isApprovedMember());

        $summaryReports = FinancialReport::query()
            ->published()
            ->ofType(FinancialReportType::Ringkas)
            ->withLocale($locale)
            ->orderByDesc('published_at')
            ->orderByDesc('id')
            ->get()
            ->map(fn (FinancialReport $report) => [
                'id' => $report->id,
                'title' => (string) ($report->tr('title', $locale) ?? $report->title),
                'slug' => $report->slug,
                'period' => $report->period,
                'summary' => (string) ($report->tr('summary', $locale) ?? ''),
                'published_at' => $report->published_at?->translatedFormat('d M Y'),
                'is_pdf' => strtolower(pathinfo($report->file_path, PATHINFO_EXTENSION)) === 'pdf',
                'preview_url' => route('review.financial_reports.preview_summary', $report),
                'download_url' => $canDownloadSummary
                    ? route('review.financial_reports.download_summary', $report)
                    : null,
            ])
            ->values()
            ->all();

        $latestRequest = $user
            ? FinancialReportAccessRequest::query()
                ->where('user_id', $user->id)
                ->latest('id')
                ->first()
            : null;

        $canViewDetail = $user !== null && ($user->isStaff() || $this->hasActiveApprovedAccess($user));

        $detailReports = [];
        if ($canViewDetail) {
            $detailReports = FinancialReport::query()
                ->published()
                ->ofType(FinancialReportType::Detail)
                ->withLocale($locale)
                ->orderByDesc('published_at')
                ->orderByDesc('id')
                ->get()
                ->map(fn (FinancialReport $report) => [
                    'id' => $report->id,
                    'title' => (string) ($report->tr('title', $locale) ?? $report->title),
                    'slug' => $report->slug,
                    'period' => $report->period,
                    'summary' => (string) ($report->tr('summary', $locale) ?? ''),
                    'published_at' => $report->published_at?->translatedFormat('d M Y'),
                    'is_pdf' => strtolower(pathinfo($report->file_path, PATHINFO_EXTENSION)) === 'pdf',
                    'preview_url' => URL::temporarySignedRoute(
                        'review.financial_reports.preview_detail',
                        now()->addMinutes(10),
                        ['financialReport' => $report->id],
                    ),
                    'download_url' => URL::temporarySignedRoute(
                        'review.financial_reports.download_detail',
                        now()->addMinutes(5),
                        ['financialReport' => $report->id],
                    ),
                ])
                ->values()
                ->all();
        }

        return [
            'summaryReports' => $summaryReports,
            'detailReports' => $detailReports,
            'canDownloadSummary' => $canDownloadSummary,
            'canViewDetail' => $canViewDetail,
            'isApprovedMember' => (bool) ($user && $user->isApprovedMember()),
            'canRequestAccess' => (bool) ($user && $user->can('create', FinancialReportAccessRequest::class)),
            'accessRequest' => $latestRequest ? [
                'id' => $latestRequest->id,
                'status' => $latestRequest->status->value,
                'status_label' => $latestRequest->status->label($locale),
                'reason' => $latestRequest->reason,
                'admin_note' => $latestRequest->admin_note,
                'expires_at' => $latestRequest->expires_at?->translatedFormat('d M Y H:i'),
                'is_expired' => $latestRequest->status === FinancialReportAccessStatus::Approved
                    && $latestRequest->expires_at !== null
                    && $latestRequest->expires_at->isPast(),
            ] : null,
        ];
    }

    public function hasActiveApprovedAccess(User $user): bool
    {
        return FinancialReportAccessRequest::query()
            ->where('user_id', $user->id)
            ->where('status', FinancialReportAccessStatus::Approved->value)
            ->where(function ($q): void {
                $q->whereNull('expires_at')->orWhere('expires_at', '>', now());
            })
            ->exists();
    }

    public function submitAccessRequest(User $user, string $reason): FinancialReportAccessRequest
    {
        $request = FinancialReportAccessRequest::create([
            'user_id' => $user->id,
            'status' => FinancialReportAccessStatus::Pending,
            'reason' => $reason,
        ]);

        $request->load('user');

        ActivityLog::log(
            'financial_report_access.requested',
            $user->name,
            ['request_id' => $request->id],
            $user->id
        );

        $staffMembers = User::query()
            ->whereIn('role', [Role::Admin->value, Role::Superadmin->value])
            ->get(['id', 'name', 'email', 'locale']);

        foreach ($staffMembers as $staff) {
            Mail::to($staff->email)->send(
                new FinancialReportAccessRequestedMail($request, $staff->locale ?: 'id')
            );
        }

        app(NotificationService::class)->notifyAdmins(
            type: 'report_access_request',
            title: 'Permintaan Akses Detail Laporan',
            message: "{$user->name} mengajukan permintaan akses detail laporan keuangan.",
            actionUrl: '/admin/laporan-keuangan/permintaan-akses',
            senderId: $user->id,
        );

        return $request;
    }

    public function approveAccessRequest(
        FinancialReportAccessRequest $accessRequest,
        User $admin,
        ?string $expiresAt = null,
        ?string $adminNote = null,
    ): FinancialReportAccessRequest {
        abort_unless(
            $accessRequest->status === FinancialReportAccessStatus::Pending,
            422,
            'Permintaan akses ini sudah diproses sebelumnya.'
        );

        $accessRequest->update([
            'status' => FinancialReportAccessStatus::Approved,
            'reviewed_by' => $admin->id,
            'reviewed_at' => now(),
            'expires_at' => $expiresAt ? Carbon::parse($expiresAt) : null,
            'admin_note' => $adminNote,
        ]);

        $accessRequest->load('user');

        ActivityLog::log(
            'financial_report_access.approved',
            $accessRequest->user?->name,
            ['request_id' => $accessRequest->id, 'expires_at' => $expiresAt],
            $admin->id
        );

        if ($accessRequest->user) {
            Mail::to($accessRequest->user->email)->send(
                new FinancialReportAccessReviewedMail($accessRequest)
            );

            app(NotificationService::class)->notifyUser(
                user: $accessRequest->user,
                type: 'report_access',
                title: 'Akses Detail Laporan Disetujui',
                message: 'Permintaan Anda untuk melihat detail laporan keuangan telah disetujui.',
                actionUrl: '/tinjau-kami/laporan-keuangan',
                senderId: $admin->id,
            );
        }

        return $accessRequest;
    }

    public function rejectAccessRequest(
        FinancialReportAccessRequest $accessRequest,
        User $admin,
        string $adminNote,
    ): FinancialReportAccessRequest {
        abort_unless(
            $accessRequest->status === FinancialReportAccessStatus::Pending,
            422,
            'Permintaan akses ini sudah diproses sebelumnya.'
        );

        $accessRequest->update([
            'status' => FinancialReportAccessStatus::Rejected,
            'reviewed_by' => $admin->id,
            'reviewed_at' => now(),
            'expires_at' => null,
            'admin_note' => $adminNote,
        ]);

        $accessRequest->load('user');

        ActivityLog::log(
            'financial_report_access.rejected',
            $accessRequest->user?->name,
            ['request_id' => $accessRequest->id],
            $admin->id
        );

        if ($accessRequest->user) {
            Mail::to($accessRequest->user->email)->send(
                new FinancialReportAccessReviewedMail($accessRequest)
            );

            app(NotificationService::class)->notifyUser(
                user: $accessRequest->user,
                type: 'report_access',
                title: 'Permintaan Akses Laporan Ditolak',
                message: 'Permintaan akses detail laporan keuangan Anda ditolak: '.$adminNote,
                actionUrl: '/tinjau-kami/laporan-keuangan',
                senderId: $admin->id,
            );
        }

        return $accessRequest;
    }

    /**
     * @param  array<string, mixed>  $data
     */
    public function createReport(array $data, UploadedFile $file): FinancialReport
    {
        $slug = ! empty($data['slug'])
            ? Str::slug((string) $data['slug'])
            : $this->uniqueSlug((string) $data['title']);

        $filePath = $file->store('financial-reports', 'private');
        $isPublished = (bool) ($data['is_published'] ?? false);

        return FinancialReport::create([
            'title' => $data['title'],
            'slug' => $slug,
            'type' => $data['type'],
            'period' => $data['period'],
            'summary' => $data['summary'] ?? null,
            'file_path' => $filePath,
            'is_published' => $isPublished,
            'published_at' => $isPublished
                ? (! empty($data['published_at']) ? Carbon::parse((string) $data['published_at']) : now())
                : null,
        ]);
    }

    /**
     * @param  array<string, mixed>  $data
     */
    public function updateReport(FinancialReport $report, array $data, ?UploadedFile $file = null): FinancialReport
    {
        $filePath = $report->file_path;
        if ($file) {
            if ($filePath) {
                Storage::disk('private')->delete($filePath);
            }
            $filePath = $file->store('financial-reports', 'private');
        }

        $isPublished = (bool) ($data['is_published'] ?? false);
        $publishedAt = $isPublished
            ? (! empty($data['published_at']) ? Carbon::parse((string) $data['published_at']) : ($report->published_at ?? now()))
            : null;

        $report->update([
            'title' => $data['title'],
            'slug' => ! empty($data['slug']) ? Str::slug((string) $data['slug']) : $report->slug,
            'type' => $data['type'],
            'period' => $data['period'],
            'summary' => $data['summary'] ?? null,
            'file_path' => $filePath,
            'is_published' => $isPublished,
            'published_at' => $publishedAt,
        ]);

        return $report->fresh();
    }

    public function deleteReport(FinancialReport $report): void
    {
        if ($report->file_path) {
            Storage::disk('private')->delete($report->file_path);
        }

        $report->delete();
    }

    public function streamDownload(FinancialReport $report, ?User $user, bool $inline = false): StreamedResponse
    {
        $disk = Storage::disk('private');
        abort_unless($report->file_path && $disk->exists($report->file_path), 404);

        if ($report->type === FinancialReportType::Detail) {
            ActivityLog::log(
                'financial_report.downloaded',
                $report->title,
                [
                    'report_id' => $report->id,
                    'period' => $report->period,
                    'mode' => $inline ? 'preview' : 'download',
                ],
                $user?->id
            );
        }

        $ext = strtolower(pathinfo($report->file_path, PATHINFO_EXTENSION) ?: 'pdf');
        $filename = Str::slug($report->title ?: 'laporan-keuangan').'.'.$ext;

        if ($inline) {
            $mime = match ($ext) {
                'pdf' => 'application/pdf',
                'csv' => 'text/csv',
                'xls' => 'application/vnd.ms-excel',
                'xlsx' => 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
                default => 'application/octet-stream',
            };

            return $disk->response($report->file_path, $filename, [
                'Content-Type' => $mime,
                'Content-Disposition' => 'inline; filename="'.$filename.'"',
                'X-Content-Type-Options' => 'nosniff',
                'Cache-Control' => 'private, no-store',
            ]);
        }

        return $disk->download($report->file_path, $filename);
    }

    /**
     * Riwayat pengunduhan / pembukaan laporan detail oleh anggota untuk halaman Admin.
     *
     * @return list<array<string, mixed>>
     */
    public function detailDownloadHistory(int $limit = 50): array
    {
        return ActivityLog::query()
            ->where('action', 'financial_report.downloaded')
            ->with('user:id,name,email,member_number')
            ->latest('id')
            ->limit($limit)
            ->get()
            ->map(fn (ActivityLog $log) => [
                'id' => $log->id,
                'user_name' => $log->user?->name ?? '-',
                'user_email' => $log->user?->email ?? '-',
                'member_number' => $log->user?->member_number,
                'report_title' => $log->subject ?? '-',
                'period' => $log->meta['period'] ?? '-',
                'mode' => ($log->meta['mode'] ?? 'download') === 'preview' ? 'Pratinjau' : 'Unduh',
                'downloaded_at' => $log->created_at?->translatedFormat('d M Y H:i'),
            ])
            ->values()
            ->all();
    }

    private function uniqueSlug(string $title): string
    {
        $base = Str::slug($title) ?: 'laporan-keuangan';
        $slug = $base;
        $counter = 2;

        while (FinancialReport::where('slug', $slug)->exists()) {
            $slug = "{$base}-{$counter}";
            $counter++;
        }

        return $slug;
    }
}
