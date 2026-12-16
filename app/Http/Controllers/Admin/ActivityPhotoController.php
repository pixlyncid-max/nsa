<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\ActivityLog;
use App\Models\ActivityPhoto;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;
use Inertia\Response;

class ActivityPhotoController extends Controller
{
    public function index(Request $request): Response
    {
        $keyword = trim((string) $request->input('q', ''));

        $photos = ActivityPhoto::query()
            ->with('creator:id,name')
            ->when($keyword !== '', function ($query) use ($keyword) {
                $query->where(function ($q) use ($keyword) {
                    $q->where('title', 'like', "%{$keyword}%")
                        ->orWhere('location', 'like', "%{$keyword}%")
                        ->orWhere('caption', 'like', "%{$keyword}%");
                });
            })
            ->ordered()
            ->paginate(12)
            ->withQueryString()
            ->through(fn (ActivityPhoto $photo) => [
                'id' => $photo->id,
                'title' => $photo->title,
                'caption' => $photo->caption,
                'location' => $photo->location,
                'activity_date' => $photo->activity_date?->format('Y-m-d'),
                'activity_date_label' => $photo->activity_date?->translatedFormat('d M Y'),
                'sort_order' => $photo->sort_order,
                'is_active' => $photo->is_active,
                'image_url' => $photo->imageUrl(),
                'creator_name' => $photo->creator?->name,
                'created_at' => $photo->created_at?->translatedFormat('d M Y'),
            ]);

        return Inertia::render('Admin/ActivityPhotos/Index', [
            'photos' => $photos,
            'filters' => [
                'q' => $keyword,
            ],
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'title' => ['required', 'string', 'max:255'],
            'caption' => ['nullable', 'string', 'max:1000'],
            'location' => ['nullable', 'string', 'max:255'],
            'activity_date' => ['nullable', 'date'],
            'sort_order' => ['nullable', 'integer', 'min:0'],
            'is_active' => ['nullable', 'boolean'],
            'image' => ['required', 'image', 'mimes:jpg,jpeg,png,webp', 'max:5120'],
        ]);

        $imagePath = $request->file('image')->store('activity-photos', 'public');

        $photo = ActivityPhoto::create([
            'title' => $validated['title'],
            'caption' => $validated['caption'] ?? null,
            'location' => $validated['location'] ?? null,
            'activity_date' => $validated['activity_date'] ?? null,
            'sort_order' => $validated['sort_order'] ?? 0,
            'is_active' => array_key_exists('is_active', $validated) ? (bool) $validated['is_active'] : true,
            'image_path' => $imagePath,
            'created_by' => $request->user()?->id,
        ]);

        ActivityLog::log('create_activity_photo', "Menambah foto kegiatan: {$photo->title}");

        return back()->with('success', "Foto kegiatan \"{$photo->title}\" berhasil ditambahkan.");
    }

    public function update(ActivityPhoto $activityPhoto, Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'title' => ['required', 'string', 'max:255'],
            'caption' => ['nullable', 'string', 'max:1000'],
            'location' => ['nullable', 'string', 'max:255'],
            'activity_date' => ['nullable', 'date'],
            'sort_order' => ['nullable', 'integer', 'min:0'],
            'is_active' => ['nullable', 'boolean'],
            'image' => ['nullable', 'image', 'mimes:jpg,jpeg,png,webp', 'max:5120'],
        ]);

        $imagePath = $activityPhoto->image_path;
        if ($request->hasFile('image')) {
            if ($activityPhoto->image_path) {
                Storage::disk('public')->delete($activityPhoto->image_path);
            }
            $imagePath = $request->file('image')->store('activity-photos', 'public');
        }

        $activityPhoto->update([
            'title' => $validated['title'],
            'caption' => $validated['caption'] ?? null,
            'location' => $validated['location'] ?? null,
            'activity_date' => $validated['activity_date'] ?? null,
            'sort_order' => $validated['sort_order'] ?? $activityPhoto->sort_order,
            'is_active' => array_key_exists('is_active', $validated) ? (bool) $validated['is_active'] : $activityPhoto->is_active,
            'image_path' => $imagePath,
        ]);

        ActivityLog::log('update_activity_photo', "Memperbarui foto kegiatan: {$activityPhoto->title}");

        return back()->with('success', "Foto kegiatan \"{$activityPhoto->title}\" berhasil diperbarui.");
    }

    public function destroy(ActivityPhoto $activityPhoto): RedirectResponse
    {
        $title = $activityPhoto->title;
        if ($activityPhoto->image_path) {
            Storage::disk('public')->delete($activityPhoto->image_path);
        }

        $activityPhoto->delete();

        ActivityLog::log('delete_activity_photo', "Menghapus foto kegiatan: {$title}");

        return back()->with('success', "Foto kegiatan \"{$title}\" berhasil dihapus.");
    }
}
