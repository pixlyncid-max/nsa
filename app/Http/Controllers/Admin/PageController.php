<?php

namespace App\Http\Controllers\Admin;

use App\Enums\Role;
use App\Http\Controllers\Controller;
use App\Models\ActivityLog;
use App\Models\Page;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class PageController extends Controller
{
    public function index(Request $request): RedirectResponse
    {
        if ($request->user()?->role === Role::Superadmin) {
            return redirect()->route('admin.site-texts.index', ['group' => 'about']);
        }

        return redirect()->route('admin.index');
    }

    public function edit(Page $page): Response
    {
        return Inertia::render('Admin/Pages/Edit', [
            'page' => [
                'id' => $page->id,
                'slug' => $page->slug,
                'title' => $page->title,
                'body' => $page->body,
            ],
        ]);
    }

    public function update(Page $page, Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'title' => ['required', 'string', 'max:255'],
            'body' => ['required', 'array'],
        ]);

        $page->update($validated);

        ActivityLog::log('update_page', "Memperbarui halaman statis: {$page->title}");

        return redirect()->route('admin.pages.index')->with('success', "Halaman {$page->title} berhasil diperbarui.");
    }
}
