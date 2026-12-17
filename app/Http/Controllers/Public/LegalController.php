<?php

namespace App\Http\Controllers\Public;

use App\Http\Controllers\Controller;
use App\Models\Setting;
use App\Support\Brand;
use App\Support\LegalContent;
use Inertia\Inertia;
use Inertia\Response;

class LegalController extends Controller
{
    public function privacy(): Response
    {
        $locale = app()->getLocale() === 'en' ? 'en' : 'id';
        $brandShort = Brand::shortName();

        $savedContent = $locale === 'en'
            ? Setting::get('privacy_policy_content_en')
            : Setting::get('privacy_policy_content');
        $content = is_string($savedContent) && trim($savedContent) !== ''
            ? $savedContent
            : ($locale === 'en'
                ? LegalContent::defaultPrivacyEnHtml($brandShort)
                : LegalContent::defaultPrivacyHtml($brandShort));

        $title = $locale === 'en' ? 'Privacy Policy' : 'Kebijakan Privasi';
        $description = $locale === 'en'
            ? "Privacy Policy and personal data protection notice of {$brandShort}."
            : "Kebijakan Privasi dan perlindungan data pribadi anggota serta pengguna {$brandShort}.";

        return Inertia::render('Public/Legal/Privacy', [
            'content' => $content,
        ])->withViewData('seo', [
            'title' => "{$title} | {$brandShort}",
            'description' => $description,
            'ssr' => [
                'h1' => $title,
                'description' => $description,
                'links' => [
                    ['href' => $locale === 'en' ? '/en/syarat-ketentuan' : '/syarat-ketentuan', 'label' => $locale === 'en' ? 'Terms & Conditions' : 'Syarat & Ketentuan'],
                    ['href' => $locale === 'en' ? '/en/kontak' : '/kontak', 'label' => $locale === 'en' ? 'Contact' : 'Kontak'],
                ],
            ],
        ]);
    }

    public function terms(): Response
    {
        $locale = app()->getLocale() === 'en' ? 'en' : 'id';
        $brandName = Brand::name();
        $brandShort = Brand::shortName();

        $savedContent = $locale === 'en'
            ? Setting::get('terms_content_en')
            : Setting::get('terms_content');
        $content = is_string($savedContent) && trim($savedContent) !== ''
            ? $savedContent
            : ($locale === 'en'
                ? LegalContent::defaultTermsEnHtml($brandName, $brandShort)
                : LegalContent::defaultTermsHtml($brandName, $brandShort));

        $title = $locale === 'en' ? 'Terms & Conditions' : 'Syarat & Ketentuan';
        $description = $locale === 'en'
            ? "Terms and conditions for using {$brandShort} website, membership, and catalog services."
            : "Syarat dan ketentuan penggunaan situs, keanggotaan, dan layanan katalog {$brandShort}.";

        return Inertia::render('Public/Legal/Terms', [
            'content' => $content,
        ])->withViewData('seo', [
            'title' => "{$title} | {$brandShort}",
            'description' => $description,
            'ssr' => [
                'h1' => $title,
                'description' => $description,
                'links' => [
                    ['href' => $locale === 'en' ? '/en/kebijakan-privasi' : '/kebijakan-privasi', 'label' => $locale === 'en' ? 'Privacy Policy' : 'Kebijakan Privasi'],
                    ['href' => $locale === 'en' ? '/en/kontak' : '/kontak', 'label' => $locale === 'en' ? 'Contact' : 'Kontak'],
                ],
            ],
        ]);
    }
}
