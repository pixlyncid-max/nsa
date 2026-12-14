<?php

namespace App\Http\Controllers\Public;

use App\Http\Controllers\Controller;
use App\Models\DppMember;
use App\Support\Brand;
use App\Support\LocaleUrl;
use App\Support\PublicMediaUrl;
use Inertia\Inertia;
use Inertia\Response;

class DppController extends Controller
{
    /**
     * Tampilkan susunan Dewan Pengurus Pusat (DPP) NSA.
     * Nama pengurus tidak diterjemahkan; jabatan & bio mengikuti bahasa aktif.
     */
    public function index(): Response
    {
        $locale = app()->getLocale();
        $members = DppMember::orderBy('order')
            ->withLocale($locale)
            ->get()
            ->map(fn (DppMember $member) => [
                'id' => $member->id,
                'name' => $member->name,
                'position' => $member->tr('position', $locale),
                'photo' => PublicMediaUrl::resolve($member->photo),
                'order' => $member->order,
                'period' => $member->period,
                'bio' => $member->tr('bio', $locale),
            ]);

        $seoTitle = ($locale === 'en' ? 'Central Executive Board (DPP)' : 'Dewan Pengurus Pusat (DPP)').' | '.Brand::shortName();
        $seoDescription = $locale === 'en'
            ? 'National leadership structure of the Central Executive Board (DPP) of '.Brand::name().'.'
            : 'Susunan pengurus nasional Dewan Pengurus Pusat (DPP) '.Brand::name().'.';

        return Inertia::render('Public/Organization/Dpp', [
            'members' => $members,
        ])->withViewData('seo', [
            'title' => $seoTitle,
            'description' => $seoDescription,
            'ssr' => [
                'h1' => $locale === 'en' ? 'Central Executive Board (DPP)' : 'Dewan Pengurus Pusat (DPP)',
                'description' => $seoDescription,
                'links' => [
                    ['href' => LocaleUrl::route('organization.dpw', [], false, $locale), 'label' => 'DPW'],
                    ['href' => LocaleUrl::route('organization.dpc', [], false, $locale), 'label' => 'DPC'],
                ],
            ],
        ]);
    }
}
