<?php

namespace App\Mail;

use App\Enums\FinancialReportAccessStatus;
use App\Models\FinancialReportAccessRequest;
use App\Support\Brand;
use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class FinancialReportAccessReviewedMail extends Mailable
{
    use Queueable, SerializesModels;

    public function __construct(
        public FinancialReportAccessRequest $accessRequest,
    ) {
        $this->locale($this->accessRequest->user?->locale ?: app()->getLocale());
    }

    public function envelope(): Envelope
    {
        $isEn = $this->resolveLocale() === 'en';
        $brandShort = Brand::shortName();
        $approved = $this->accessRequest->status === FinancialReportAccessStatus::Approved;

        if ($isEn) {
            $subject = $approved
                ? "[{$brandShort}] Your Detailed Financial Report Access Is Approved"
                : "[{$brandShort}] Update on Your Detailed Financial Report Access Request";
        } else {
            $subject = $approved
                ? "[{$brandShort}] Akses Laporan Keuangan Detail Anda Disetujui"
                : "[{$brandShort}] Pembaruan Permintaan Akses Laporan Keuangan Detail";
        }

        return new Envelope(subject: $subject);
    }

    public function content(): Content
    {
        $isEn = $this->resolveLocale() === 'en';
        $approved = $this->accessRequest->status === FinancialReportAccessStatus::Approved;
        $brandName = e(Brand::name());
        $brandShort = e(Brand::shortName());
        $userName = e($this->accessRequest->user?->name ?? '-');
        $adminNote = $this->accessRequest->admin_note ? e($this->accessRequest->admin_note) : null;
        $expiresAt = $this->accessRequest->expires_at?->translatedFormat('d M Y H:i');
        $targetUrl = url($isEn ? '/en/tinjau-kami/laporan-keuangan' : '/tinjau-kami/laporan-keuangan');

        $subtitle = $isEn
            ? 'Financial Transparency Portal'
            : 'Portal Transparansi Laporan Keuangan';

        $body = $approved
            ? ($isEn
                ? 'Your request to access detailed financial reports has been approved.'
                : 'Permintaan akses Anda untuk melihat dan mengunduh laporan keuangan detail telah disetujui.')
            : ($isEn
                ? 'Your request to access detailed financial reports could not be approved at this time.'
                : 'Permintaan akses Anda untuk melihat laporan keuangan detail belum dapat disetujui.');

        $noteBlock = $adminNote
            ? '<p style="margin-top: 12px;"><strong>'.($isEn ? 'Admin Note' : 'Catatan Admin').':</strong> '.$adminNote.'</p>'
            : '';

        $expiryBlock = ($approved && $expiresAt)
            ? '<p style="margin-top: 8px;"><strong>'.($isEn ? 'Valid Until' : 'Berlaku Hingga').':</strong> '.e($expiresAt).'</p>'
            : '';

        $cta = $isEn ? 'Open Financial Reports' : 'Buka Halaman Laporan Keuangan';

        return new Content(
            htmlString: '
            <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; color: #1e293b;">
                <div style="text-align: center; margin-bottom: 24px;">
                    <h2 style="color: #014081; margin: 0;">'.$brandName.'</h2>
                    <p style="color: #64748b; font-size: 14px; margin-top: 4px;">'.$subtitle.'</p>
                </div>
                <div style="background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 20px;">
                    <p>'.($isEn ? 'Hello' : 'Halo').', <strong>'.$userName.'</strong>,</p>
                    <p>'.$body.'</p>
                    '.$expiryBlock.$noteBlock.'
                    <div style="text-align: center; margin: 24px 0;">
                        <a href="'.$targetUrl.'" style="display: inline-block; background-color: #056ED4; color: #ffffff; padding: 12px 24px; text-decoration: none; border-radius: 8px; font-weight: bold;">'.$cta.'</a>
                    </div>
                    <p style="font-size: 13px; color: #64748b; margin-top: 20px;">'.$brandShort.' &bull; '.e(Brand::supportEmail()).'</p>
                </div>
            </div>
            ',
        );
    }

    private function resolveLocale(): string
    {
        $loc = $this->accessRequest->user?->locale ?: app()->getLocale();

        return $loc === 'en' ? 'en' : 'id';
    }
}
