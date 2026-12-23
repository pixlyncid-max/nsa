<?php

namespace App\Actions\Admin;

use App\Enums\MembershipStatus;
use App\Mail\MemberApprovedMail;
use App\Models\ActivityLog;
use App\Models\MemberReviewLog;
use App\Models\User;
use App\Services\NotificationService;
use App\Services\StatisticService;
use App\Support\Brand;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Schema;

class ApproveMember
{
    public function __construct(
        protected StatisticService $statisticService
    ) {}

    /**
     * Setujui pendaftaran anggota: buat nomor anggota otomatis (format {brand}-YYYY-00001),
     * status approved, perbarui application, log keputusan, bersihkan cache statistik,
     * dan kirim email konfirmasi ke pemohon.
     */
    public function execute(User $user, User $admin, ?string $note = null, ?string $membershipTier = null): User
    {
        return DB::transaction(function () use ($user, $admin, $note, $membershipTier) {
            $memberNumber = $this->generateMemberNumber($user);

            // Update user model
            $user->update([
                'membership_status' => MembershipStatus::Approved,
                'member_number' => $memberNumber,
                'verification_token' => $user->verification_token ?: bin2hex(random_bytes(16)),
            ]);

            // Update member_applications jika ada
            if ($user->application) {
                $appUpdates = [
                    'status' => MembershipStatus::Approved,
                    'approved_at' => now(),
                    'member_number' => $memberNumber,
                ];
                if (
                    $membershipTier !== null
                    && $membershipTier !== ''
                    && Schema::hasColumn($user->application->getTable(), 'membership_tier')
                ) {
                    $appUpdates['membership_tier'] = $membershipTier;
                }
                $user->application->update($appUpdates);

                // Tandai invoice dan payment sebagai paid/confirmed
                $invoice = $user->application->invoices()->where('status', '!=', 'rejected')->latest()->first();
                if ($invoice) {
                    $invoice->update(['status' => 'paid']);
                    $payment = $invoice->payments()->latest()->first();
                    if ($payment) {
                        $payment->update([
                            'status' => 'confirmed',
                            'confirmed_by' => $admin->id,
                            'confirmed_at' => now(),
                        ]);
                    }
                }
            }

            // Catat log keputusan verifikasi
            $tierPrefix = $membershipTier ? "Jenis keanggotaan ditetapkan: {$membershipTier}. " : '';
            MemberReviewLog::create([
                'user_id' => $user->id,
                'admin_id' => $admin->id,
                'action' => 'approved',
                'note' => $tierPrefix.($note ?: 'Pendaftaran anggota telah disetujui.'),
            ]);

            ActivityLog::log(
                action: 'approve_member',
                subject: "Anggota #{$user->id} ({$user->name}) disetujui".($membershipTier ? " ({$membershipTier})" : '')." dengan NTA: {$memberNumber}",
                meta: [
                    'member_id' => $user->id,
                    'member_number' => $memberNumber,
                    'membership_tier' => $membershipTier,
                    'note' => $note,
                ],
                userId: $admin->id,
            );

            // Bersihkan cache statistik agar data komoditas anggota langsung terintegrasi
            try {
                $this->statisticService->clearCache();
            } catch (\Throwable $e) {
                report($e);
            }

            // Kirim email notifikasi persetujuan
            $freshUser = $user->fresh('application');
            try {
                Mail::to($user->email)->send(new MemberApprovedMail($freshUser));
            } catch (\Throwable $e) {
                report($e);
            }

            app(NotificationService::class)->notifyUser(
                user: $freshUser,
                type: 'verification',
                title: 'Keanggotaan Resmi Disetujui',
                message: "Selamat! Pengajuan keanggotaan Anda telah disetujui dengan Nomor Anggota {$memberNumber}.",
                actionUrl: '/anggota',
                senderId: $admin->id,
            );

            return $freshUser;
        });
    }

    /**
     * Buat nomor anggota unik berformat NSA-{KodeWilayah}-{Jabatan}-{TahunBergabung}-{Urutan}
     * (Jabatan = singkatan kategori kegiatan utama dari Langkah 2).
     */
    public function generateMemberNumber(?User $user = null): string
    {
        $year = now()->format('Y');
        $shortName = Brand::shortName();
        $regionCode = $this->resolveRegionCode($user);
        $roleCode = $this->resolveCategoryAbbreviation($user);

        // Hitung urutan berdasarkan nomor anggota pada tahun berjalan dengan pessimistic lock
        $existingNumbers = User::where('member_number', 'like', "{$shortName}-%-{$year}-%")
            ->lockForUpdate()
            ->pluck('member_number');

        $maxSeq = 0;
        foreach ($existingNumbers as $num) {
            if (is_string($num) && preg_match('/-(\d{5})$/', $num, $matches)) {
                $maxSeq = max($maxSeq, (int) $matches[1]);
            }
        }

        $nextSeq = $maxSeq + 1;
        $prefix = "{$shortName}-{$regionCode}-{$roleCode}-{$year}-";
        $candidate = $prefix.str_pad((string) $nextSeq, 5, '0', STR_PAD_LEFT);

        while (User::where('member_number', $candidate)->exists()) {
            $nextSeq++;
            $candidate = $prefix.str_pad((string) $nextSeq, 5, '0', STR_PAD_LEFT);
        }

        return $candidate;
    }

    protected function resolveRegionCode(?User $user): string
    {
        if (! $user) {
            return '0000';
        }

        $app = $user->application;
        $regencyId = null;

        if ($app) {
            $bizLoc = $app->locations()->where('kind', 'business')->first();
            $domLoc = $app->locations()->where('kind', 'domicile')->first();

            if ($app->region_code_source === 'business' && $bizLoc?->regency_id) {
                $regencyId = $bizLoc->regency_id;
            } else {
                $regencyId = $domLoc?->regency_id
                    ?? ($app->identity?->ktp_address['regency_id'] ?? null)
                    ?? $bizLoc?->regency_id;
            }
        }

        $regencyId = $regencyId
            ?? $user->business?->regency_id
            ?? $user->profile?->regency_id;

        if (! $regencyId) {
            return '0000';
        }

        return str_pad((string) $regencyId, 4, '0', STR_PAD_LEFT);
    }

    protected function resolveCategoryAbbreviation(?User $user): string
    {
        $app = $user?->application;
        $rawCategory = trim((string) ($app?->membership_category ?? ''));

        if ($rawCategory === 'Lainnya' && ! empty($app?->membership_category_custom)) {
            $rawCategory = trim((string) $app->membership_category_custom);
        }

        if ($rawCategory === '') {
            return 'UMM';
        }

        $lower = strtolower($rawCategory);
        if (str_contains($lower, 'pembudidaya')) {
            return 'PBD';
        }
        if (str_contains($lower, 'pembenih')) {
            return 'PMB';
        }
        if (str_contains($lower, 'pengolah') || str_contains($lower, 'pemasar')) {
            return 'PPH';
        }
        if (str_contains($lower, 'pakan') || str_contains($lower, 'sarana') || str_contains($lower, 'prasarana')) {
            return 'PSP';
        }
        if (str_contains($lower, 'buyer') || str_contains($lower, 'ekspor')) {
            return 'BYR';
        }
        if (str_contains($lower, 'akademisi') || str_contains($lower, 'peneliti') || str_contains($lower, 'konsultan')) {
            return 'APK';
        }

        $words = preg_split('/[\s,&\/-]+/', strtoupper($rawCategory), -1, PREG_SPLIT_NO_EMPTY) ?: [];
        $abbr = '';
        foreach ($words as $w) {
            if (in_array($w, ['DAN', 'DI', 'KE', 'DARI', 'ATAU'], true)) {
                continue;
            }
            $abbr .= substr($w, 0, 1);
            if (strlen($abbr) >= 3) {
                break;
            }
        }

        return $abbr !== '' ? $abbr : 'UMM';
    }
}
