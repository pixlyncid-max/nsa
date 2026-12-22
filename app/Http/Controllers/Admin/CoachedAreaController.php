<?php

namespace App\Http\Controllers\Admin;

use App\Enums\CoachedAreaStatus;
use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\StoreCoachedAreaRequest;
use App\Http\Requests\Admin\StoreCoachedAreaUpdateRequest;
use App\Http\Requests\Admin\UpdateCoachedAreaRequest;
use App\Models\CoachedArea;
use App\Models\CoachedAreaUpdate;
use App\Services\CoachedAreaService;
use Illuminate\Foundation\Auth\Access\AuthorizesRequests;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;
use Inertia\Response;

class CoachedAreaController extends Controller
{
    use AuthorizesRequests;

    public function __construct(
        private readonly CoachedAreaService $service,
    ) {}

    public function index(Request $request): Response
    {
        $this->authorize('viewAny', CoachedArea::class);

        $search = $request->query('search');
        $status = $request->query('status');

        $areas = CoachedArea::query()
            ->with([
                'province',
                'regency.province',
                'district.regency.province',
                'village.district.regency.province',
            ])
            ->withCount('updates')
            ->when($search, function ($query, $search): void {
                $query->where(function ($q) use ($search): void {
                    $q->where('title', 'like', "%{$search}%")
                        ->orWhere('summary', 'like', "%{$search}%");
                });
            })
            ->when($status, fn ($query, $st) => $query->where('status', $st))
            ->latest('id')
            ->get()
            ->map(fn (CoachedArea $area) => [
                'id' => $area->id,
                'title' => $area->title,
                'slug' => $area->slug,
                'region_label' => $area->regionLabel(),
                'progress_percent' => $area->progress_percent,
                'status' => $area->status->value,
                'status_label' => $area->status->label(),
                'cover_url' => $area->cover_url,
                'is_published' => $area->is_published,
                'updates_count' => $area->updates_count,
            ]);

        return Inertia::render('Admin/CoachedAreas/Index', [
            'areas' => $areas,
            'statuses' => $this->statusOptions(),
            'filters' => [
                'search' => $search ?? '',
                'status' => $status ?? '',
            ],
        ]);
    }

    public function create(): Response
    {
        $this->authorize('create', CoachedArea::class);

        return Inertia::render('Admin/CoachedAreas/Form', [
            'area' => null,
            'statuses' => $this->statusOptions(),
        ]);
    }

    public function store(StoreCoachedAreaRequest $request): RedirectResponse
    {
        $this->authorize('create', CoachedArea::class);

        $area = $this->service->create(
            $request->validated(),
            $request->file('cover'),
            $request->file('gallery_files', []),
        );

        return redirect()
            ->route('admin.coached-areas.edit', $area)
            ->with('success', 'Wilayah binaan berhasil ditambahkan.');
    }

    public function edit(CoachedArea $coachedArea): Response
    {
        $this->authorize('update', $coachedArea);

        $coachedArea->loadMissing([
            'province',
            'regency.province',
            'district.regency.province',
            'village.district.regency.province',
            'updates',
        ]);

        $hierarchy = $coachedArea->resolvedHierarchy();
        $galleryItems = collect(is_array($coachedArea->gallery) ? $coachedArea->gallery : [])
            ->filter(fn ($p) => is_string($p) && $p !== '')
            ->map(fn (string $path) => [
                'path' => $path,
                'url' => Storage::disk('public')->url($path),
            ])
            ->values()
            ->all();

        return Inertia::render('Admin/CoachedAreas/Form', [
            'area' => [
                'id' => $coachedArea->id,
                'title' => $coachedArea->title,
                'slug' => $coachedArea->slug,
                'summary' => $coachedArea->summary,
                'description' => $coachedArea->description,
                'province_id' => $hierarchy['province']?->id,
                'regency_id' => $hierarchy['regency']?->id,
                'district_id' => $hierarchy['district']?->id,
                'village_id' => $hierarchy['village']?->id,
                'region_label' => $coachedArea->regionLabel(),
                'progress_percent' => $coachedArea->progress_percent,
                'status' => $coachedArea->status->value,
                'cover_url' => $coachedArea->cover_url,
                'gallery' => $galleryItems,
                'is_published' => $coachedArea->is_published,
                'updates' => $coachedArea->updates->map(fn (CoachedAreaUpdate $u) => [
                    'id' => $u->id,
                    'date' => $u->date?->format('Y-m-d'),
                    'date_formatted' => $u->date?->translatedFormat('d M Y'),
                    'title' => $u->title,
                    'note' => $u->note,
                    'percent' => $u->percent,
                ])->values()->all(),
            ],
            'statuses' => $this->statusOptions(),
        ]);
    }

    public function update(UpdateCoachedAreaRequest $request, CoachedArea $coachedArea): RedirectResponse
    {
        $this->authorize('update', $coachedArea);

        $this->service->update(
            $coachedArea,
            $request->validated(),
            $request->file('cover'),
            $request->file('gallery_files', []),
            $request->input('removed_gallery', []),
        );

        return back()->with('success', 'Perubahan wilayah binaan berhasil disimpan.');
    }

    public function destroy(CoachedArea $coachedArea): RedirectResponse
    {
        $this->authorize('delete', $coachedArea);

        $this->service->delete($coachedArea);

        return redirect()
            ->route('admin.coached-areas.index')
            ->with('success', 'Wilayah binaan berhasil dihapus.');
    }

    public function storeUpdate(StoreCoachedAreaUpdateRequest $request, CoachedArea $coachedArea): RedirectResponse
    {
        $this->authorize('update', $coachedArea);

        $this->service->addUpdate($coachedArea, $request->validated());

        return back()->with('success', 'Pembaruan progres wilayah binaan berhasil ditambahkan.');
    }

    public function destroyUpdate(CoachedArea $coachedArea, CoachedAreaUpdate $update): RedirectResponse
    {
        $this->authorize('update', $coachedArea);

        abort_unless($update->coached_area_id === $coachedArea->id, 404);

        $this->service->deleteUpdate($update);

        return back()->with('success', 'Catatan pembaruan progres berhasil dihapus.');
    }

    /**
     * @return list<array{value: string, label: string}>
     */
    private function statusOptions(): array
    {
        return array_map(
            fn (CoachedAreaStatus $st) => [
                'value' => $st->value,
                'label' => $st->label(),
            ],
            CoachedAreaStatus::cases()
        );
    }
}
