<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\ActivityLog;
use App\Models\Partner;
use App\Services\StatisticService;
use App\Support\PublicMediaUrl;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;
use Inertia\Response;

class PartnerController extends Controller
{
    public function index(): Response
    {
        $partners = Partner::orderBy('order')->get()->map(fn ($p) => [
            'id' => $p->id,
            'name' => $p->name,
            'type' => $p->type,
            'url' => $p->url,
            'order' => $p->order,
            'logo_url' => PublicMediaUrl::resolve($p->logo),
        ]);

        return Inertia::render('Admin/Partners/Index', [
            'partners' => $partners,
            'types' => [
                ['value' => 'instansi', 'label' => 'Instansi Pemerintah'],
                ['value' => 'swasta', 'label' => 'Sektor Swasta / Korporasi'],
                ['value' => 'akademik', 'label' => 'Universitas / Lembaga Riset'],
                ['value' => 'asosiasi', 'label' => 'Asosiasi & Komunitas'],
            ],
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'type' => ['nullable', 'string', 'max:100'],
            'url' => ['nullable', 'url', 'max:255'],
            'order' => ['nullable', 'integer'],
            'logo' => ['nullable', 'image', 'max:3072'],
        ]);

        $logoPath = $request->hasFile('logo')
            ? $request->file('logo')->store('partners', 'public')
            : null;

        $partner = Partner::create([
            'name' => $validated['name'],
            'logo' => $logoPath,
            'type' => $validated['type'] ?? 'Instansi Pemerintah',
            'url' => $validated['url'] ?? null,
            'order' => $validated['order'] ?? 0,
        ]);

        app(StatisticService::class)->clearCache();
        ActivityLog::log('create_partner', "Menambah mitra baru: {$partner->name}");

        return back()->with('success', "Lembaga/Mitra {$partner->name} berhasil ditambahkan.");
    }

    public function update(Partner $partner, Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'type' => ['nullable', 'string', 'max:100'],
            'url' => ['nullable', 'url', 'max:255'],
            'order' => ['nullable', 'integer'],
            'logo' => ['nullable', 'image', 'max:3072'],
        ]);

        $logoPath = $partner->logo;
        if ($request->hasFile('logo')) {
            if ($partner->logo) {
                Storage::disk('public')->delete($partner->logo);
            }
            $logoPath = $request->file('logo')->store('partners', 'public');
        }

        $partner->update([
            'name' => $validated['name'],
            'logo' => $logoPath,
            'type' => $validated['type'] ?? $partner->type,
            'url' => $validated['url'] ?? null,
            'order' => $validated['order'] ?? $partner->order,
        ]);

        app(StatisticService::class)->clearCache();
        ActivityLog::log('update_partner', "Memperbarui mitra: {$partner->name}");

        return back()->with('success', "Lembaga/Mitra {$partner->name} berhasil diperbarui.");
    }

    public function seedDefaults(): RedirectResponse
    {
        if (Partner::count() === 0) {
            $defaults = [
                ['name' => 'Kementerian Kelautan & Perikanan', 'type' => 'Regulator & Pembina', 'order' => 1],
                ['name' => 'Fakultas Perikanan IPB', 'type' => 'Riset Budidaya', 'order' => 2],
                ['name' => 'Balai Riset Budidaya Air Tawar', 'type' => 'Pemuliaan Benih', 'order' => 3],
                ['name' => 'Himpunan Nelayan Seluruh Indonesia', 'type' => 'Organisasi Profesi', 'order' => 4],
                ['name' => 'Masyarakat Akuakultur Indonesia', 'type' => 'Mitra Keilmuan', 'order' => 5],
                ['name' => 'Asosiasi Rantai Dingin Bahari', 'type' => 'Mitra Logistik', 'order' => 6],
            ];

            foreach ($defaults as $item) {
                Partner::create([
                    'name' => $item['name'],
                    'type' => $item['type'],
                    'logo' => null,
                    'url' => null,
                    'order' => $item['order'],
                ]);
            }

            app(StatisticService::class)->clearCache();
            ActivityLog::log('seed_default_partners', 'Memuat 6 lembaga pendukung bawaan');
        }

        return back()->with('success', 'Daftar 6 lembaga pendukung bawaan berhasil dimuat. Anda sekarang bisa mengedit atau menambahkan logo masing-masing.');
    }

    public function destroy(Partner $partner): RedirectResponse
    {
        $name = $partner->name;
        if ($partner->logo) {
            Storage::disk('public')->delete($partner->logo);
        }
        $partner->delete();

        app(StatisticService::class)->clearCache();
        ActivityLog::log('delete_partner', "Menghapus mitra: {$name}");

        return back()->with('success', "Lembaga/Mitra {$name} berhasil dihapus.");
    }
}
