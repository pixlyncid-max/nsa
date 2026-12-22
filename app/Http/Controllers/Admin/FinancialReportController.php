<?php

namespace App\Http\Controllers\Admin;

use App\Enums\FinancialReportAccessStatus;
use App\Enums\FinancialReportType;
use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\ApproveFinancialReportAccessRequest;
use App\Http\Requests\Admin\RejectFinancialReportAccessRequest;
use App\Http\Requests\Admin\StoreFinancialReportRequest;
use App\Http\Requests\Admin\UpdateFinancialReportRequest;
use App\Models\FinancialReport;
use App\Models\FinancialReportAccessRequest;
use App\Services\FinancialReportService;
use Illuminate\Foundation\Auth\Access\AuthorizesRequests;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;

class FinancialReportController extends Controller
{
    use AuthorizesRequests;

    public function __construct(
        private readonly FinancialReportService $service,
    ) {}

    public function index(Request $request): Response
    {
        $this->authorize('viewAny', FinancialReport::class);

        $type = $request->query('type');
        $search = $request->query('search');

        $reports = FinancialReport::query()
            ->when($search, function ($query, $search): void {
                $query->where(function ($q) use ($search): void {
                    $q->where('title', 'like', "%{$search}%")
                        ->orWhere('period', 'like', "%{$search}%");
                });
            })
            ->when($type, fn ($query, $t) => $query->where('type', $t))
            ->latest('id')
            ->get()
            ->map(fn (FinancialReport $report) => [
                'id' => $report->id,
                'title' => $report->title,
                'slug' => $report->slug,
                'type' => $report->type->value,
                'type_label' => $report->type->label(),
                'period' => $report->period,
                'is_published' => $report->is_published,
                'published_at' => $report->published_at?->translatedFormat('d M Y'),
                'download_url' => route('admin.financial-reports.download', $report),
            ]);

        $pendingCount = FinancialReportAccessRequest::query()
            ->where('status', FinancialReportAccessStatus::Pending->value)
            ->count();

        return Inertia::render('Admin/FinancialReports/Index', [
            'reports' => $reports,
            'pendingRequestsCount' => $pendingCount,
            'types' => $this->typeOptions(),
            'filters' => [
                'search' => $search ?? '',
                'type' => $type ?? '',
            ],
        ]);
    }

    public function create(): Response
    {
        $this->authorize('create', FinancialReport::class);

        return Inertia::render('Admin/FinancialReports/Form', [
            'report' => null,
            'types' => $this->typeOptions(),
        ]);
    }

    public function store(StoreFinancialReportRequest $request): RedirectResponse
    {
        $this->authorize('create', FinancialReport::class);

        $this->service->createReport($request->validated(), $request->file('file'));

        return redirect()
            ->route('admin.financial-reports.index')
            ->with('success', 'Laporan keuangan berhasil ditambahkan.');
    }

    public function edit(FinancialReport $financialReport): Response
    {
        $this->authorize('update', $financialReport);

        return Inertia::render('Admin/FinancialReports/Form', [
            'report' => [
                'id' => $financialReport->id,
                'title' => $financialReport->title,
                'slug' => $financialReport->slug,
                'type' => $financialReport->type->value,
                'period' => $financialReport->period,
                'summary' => $financialReport->summary,
                'is_published' => $financialReport->is_published,
                'published_at' => $financialReport->published_at?->format('Y-m-d\TH:i'),
                'file_name' => basename($financialReport->file_path),
            ],
            'types' => $this->typeOptions(),
        ]);
    }

    public function update(UpdateFinancialReportRequest $request, FinancialReport $financialReport): RedirectResponse
    {
        $this->authorize('update', $financialReport);

        $this->service->updateReport(
            $financialReport,
            $request->validated(),
            $request->file('file'),
        );

        return redirect()
            ->route('admin.financial-reports.index')
            ->with('success', 'Laporan keuangan berhasil diperbarui.');
    }

    public function destroy(FinancialReport $financialReport): RedirectResponse
    {
        $this->authorize('delete', $financialReport);

        $this->service->deleteReport($financialReport);

        return redirect()
            ->route('admin.financial-reports.index')
            ->with('success', 'Laporan keuangan berhasil dihapus.');
    }

    public function download(FinancialReport $financialReport, Request $request): StreamedResponse
    {
        $this->authorize('download', $financialReport);

        return $this->service->streamDownload($financialReport, $request->user());
    }

    public function accessRequests(Request $request): Response
    {
        $this->authorize('viewAny', FinancialReportAccessRequest::class);

        $status = $request->query('status');

        $requests = FinancialReportAccessRequest::query()
            ->with(['user:id,name,email,member_number', 'reviewer:id,name'])
            ->when($status, fn ($q, $s) => $q->where('status', $s))
            ->latest('id')
            ->get()
            ->map(fn (FinancialReportAccessRequest $req) => [
                'id' => $req->id,
                'user_name' => $req->user?->name ?? '-',
                'user_email' => $req->user?->email ?? '-',
                'member_number' => $req->user?->member_number,
                'status' => $req->status->value,
                'status_label' => $req->status->label(),
                'reason' => $req->reason,
                'admin_note' => $req->admin_note,
                'reviewer_name' => $req->reviewer?->name,
                'reviewed_at' => $req->reviewed_at?->translatedFormat('d M Y H:i'),
                'expires_at' => $req->expires_at?->translatedFormat('d M Y H:i'),
                'created_at' => $req->created_at?->translatedFormat('d M Y H:i'),
            ]);

        return Inertia::render('Admin/FinancialReports/AccessRequests', [
            'requests' => $requests,
            'downloadHistory' => $this->service->detailDownloadHistory(),
            'statuses' => array_map(
                fn (FinancialReportAccessStatus $s) => ['value' => $s->value, 'label' => $s->label()],
                FinancialReportAccessStatus::cases()
            ),
            'filters' => [
                'status' => $status ?? '',
            ],
        ]);
    }

    public function approveAccess(
        ApproveFinancialReportAccessRequest $request,
        FinancialReportAccessRequest $accessRequest,
    ): RedirectResponse {
        $this->authorize('review', $accessRequest);

        $this->service->approveAccessRequest(
            $accessRequest,
            $request->user(),
            $request->validated('expires_at'),
            $request->validated('admin_note'),
        );

        return back()->with('success', 'Permintaan akses laporan detail berhasil disetujui.');
    }

    public function rejectAccess(
        RejectFinancialReportAccessRequest $request,
        FinancialReportAccessRequest $accessRequest,
    ): RedirectResponse {
        $this->authorize('review', $accessRequest);

        $this->service->rejectAccessRequest(
            $accessRequest,
            $request->user(),
            (string) $request->validated('admin_note'),
        );

        return back()->with('success', 'Permintaan akses laporan detail telah ditolak.');
    }

    /**
     * @return list<array{value: string, label: string}>
     */
    private function typeOptions(): array
    {
        return array_map(
            fn (FinancialReportType $t) => ['value' => $t->value, 'label' => $t->label()],
            FinancialReportType::cases()
        );
    }
}
