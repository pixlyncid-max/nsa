<?php

namespace App\Mail;

use App\Models\FinancialReportAccessRequest;
use App\Support\Brand;
use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class FinancialReportAccessRequestedMail extends Mailable
{
    use Queueable, SerializesModels;

    public function __construct(
        public FinancialReportAccessRequest $accessRequest,
        public string $targetLocale = 'id',
    ) {
        $this->locale($this->targetLocale);
    }

    public function envelope(): Envelope
    {
        $brandShort = Brand::shortName();
        $applicant = $this->accessRequest->user?->name ?? '-';

        $subject = $this->targetLocale === 'en'
            ? "[{$brandShort} Admin] New Detailed Financial Report Access Request: {$applicant}"
            : "[Admin {$brandShort}] Permintaan Akses Laporan Keuangan Detail: {$applicant}";

        return new Envelope(subject: $subject);
    }

    public function content(): Content
    {
        $isEn = $this->targetLocale === 'en';
        $brandName = e(Brand::name());
        $brandShort = e(Brand::shortName());
        $applicantName = e($this->accessRequest->user?->name ?? '-');
        $memberNumber = e($this->accessRequest->user?->member_number ?? '-');
        $reason = e($this->accessRequest->reason);
        $adminUrl = url('/admin/laporan-keuangan/permintaan-akses');

        $subtitle = $isEn
            ? 'Detailed Financial Report Access Queue'
            : 'Antrean Permintaan Akses Laporan Keuangan Detail';
        $greeting = $isEn
            ? "Hello {$brandShort} Administrator,"
            : "Halo Administrator {$brandShort},";
        $intro = $isEn
            ? 'An approved member has submitted a request to access detailed financial reports:'
            : 'Seorang anggota resmi telah mengajukan permintaan akses untuk melihat dan mengunduh laporan keuangan detail:';
        $cta = $isEn ? 'Review Access Request' : 'Tinjau Permintaan Akses';

        return new Content(
            htmlString: '
            <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; color: #1e293b;">
                <div style="text-align: center; margin-bottom: 24px;">
                    <h2 style="color: #014081; margin: 0;">'.$brandName.'</h2>
                    <p style="color: #64748b; font-size: 14px; margin-top: 4px;">'.$subtitle.'</p>
                </div>
                <div style="background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 20px;">
                    <p>'.$greeting.'</p>
                    <p>'.$intro.'</p>
                    <ul style="line-height: 1.8;">
                        <li><strong>'.($isEn ? 'Applicant' : 'Pemohon').':</strong> '.$applicantName.'</li>
                        <li><strong>'.($isEn ? 'Member Number' : 'Nomor Anggota').':</strong> '.$memberNumber.'</li>
                        <li><strong>'.($isEn ? 'Reason' : 'Alasan').':</strong> '.$reason.'</li>
                    </ul>
                    <div style="text-align: center; margin: 24px 0;">
                        <a href="'.$adminUrl.'" style="display: inline-block; background-color: #014081; color: #ffffff; padding: 12px 24px; text-decoration: none; border-radius: 8px; font-weight: bold;">'.$cta.'</a>
                    </div>
                </div>
            </div>
            ',
        );
    }
}
