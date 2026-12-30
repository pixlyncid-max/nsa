<?php

namespace App\Http\Controllers\Member;

use App\Http\Controllers\Controller;
use App\Support\Brand;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class CardController extends Controller
{
    /**
     * Tampilkan Kartu Anggota Digital (KTA) NSA.
     */
    public function index(Request $request): Response
    {
        $user = $request->user()->load([
            'profile.province',
            'profile.regency',
            'profile.district',
            'profile.domicileProvince',
            'profile.domicileRegency',
            'profile.domicileDistrict',
            'application.dpc.dpw.province',
            'application.membershipPlan',
            'application.membershipType',
            'application.locations.province',
            'application.locations.regency',
            'application.locations.district',
        ]);

        $token = $user->ensureVerificationToken();
        $approvedAt = $user->application?->approved_at ?? $user->created_at ?? now();
        $validUntil = $approvedAt->copy()->addYear()->format('d F Y');
        $verificationUrl = url("/verifikasi/{$token}");

        $profile = $user->profile;
        $app = $user->application;
        $location = $app?->locations?->first();

        $provinceName = $app?->dpc?->dpw?->province?->name
            ?? ($profile?->is_domicile_same === false ? $profile?->domicileProvince?->name : null)
            ?? $profile?->province?->name
            ?? $location?->province?->name;

        $regencyName = ($profile?->is_domicile_same === false ? $profile?->domicileRegency?->name : null)
            ?? $profile?->regency?->name
            ?? $location?->regency?->name;

        $districtName = ($profile?->is_domicile_same === false ? $profile?->domicileDistrict?->name : null)
            ?? $profile?->district?->name
            ?? $location?->district?->name;

        $dpwLabel = $app?->dpc?->dpw?->name
            ? strtoupper((string) $app->dpc->dpw->name)
            : ($provinceName ? 'DPW '.strtoupper((string) $provinceName) : 'DPW KALIMANTAN TIMUR');

        $dpcLabel = $app?->dpc?->name
            ? strtoupper((string) $app->dpc->name)
            : ($regencyName
                ? 'DPC '.strtoupper((string) preg_replace('/^(KABUPATEN|KAB\.|KOTA)\s+/i', '', (string) $regencyName))
                : 'DPC SAMARINDA');

        $rawAddress = ($profile?->is_domicile_same === false ? $profile?->domicile_address : null)
            ?? $profile?->address
            ?? $location?->address;

        $regionLine = collect([$districtName, $regencyName, $provinceName])
            ->filter(fn ($v) => is_string($v) && trim($v) !== '')
            ->implode(', ');

        return Inertia::render('Member/Card', [
            'cardData' => [
                'name' => $user->name,
                'member_number' => $user->member_number ?: $app?->member_number ?: 'NSA-MEMBER',
                'avatar' => $user->avatar,
                'membership_type' => $app?->membershipType?->name
                    ?? $app?->membershipPlan?->name
                    ?? 'Anggota Biasa NSA',
                'membership_category' => $app?->membership_category_custom
                    ?? $app?->membership_category
                    ?? 'Pembudidaya',
                'dpw' => $dpwLabel,
                'dpc' => $dpcLabel,
                'address_line_1' => is_string($rawAddress) && trim($rawAddress) !== ''
                    ? trim($rawAddress)
                    : 'Alamat anggota belum dilengkapi',
                'address_line_2' => $regionLine !== '' ? $regionLine : 'Indonesia',
                'registered_at' => $approvedAt->format('d/m/Y'),
                'approved_at' => $approvedAt->format('d/m/Y'),
                'valid_until' => $validUntil,
                'verification_url' => $verificationUrl,
                'verification_token' => $token,
                'brand_name' => Brand::name(),
                'brand_short' => Brand::shortName(),
                'brand_tagline' => Brand::tagline(),
            ],
        ]);
    }
}
