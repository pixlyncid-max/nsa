<?php

namespace App\Mail;

use App\Models\MemberChangeRequest;
use App\Models\User;
use App\Support\Brand;
use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class MemberChangeRequestReviewedMail extends Mailable
{
    use Queueable, SerializesModels;

    public function __construct(
        public User $user,
        public MemberChangeRequest $changeRequest,
        public string $fieldLabel,
    ) {
        $this->locale($this->user->locale ?: app()->getLocale());
    }

    public function envelope(): Envelope
    {
        $brandShort = Brand::shortName();
        $approved = $this->changeRequest->status === 'approved';
        $subject = $approved
            ? "Permohonan Perubahan Data Disetujui - {$brandShort}"
            : "Pembaruan Status Permohonan Perubahan Data - {$brandShort}";

        return new Envelope(subject: $subject);
    }

    public function content(): Content
    {
        $brandName = e(Brand::name());
        $userName = e($this->user->name);
        $fieldLabel = e($this->fieldLabel);
        $oldValue = e($this->changeRequest->old_value);
        $newValue = e($this->changeRequest->new_value);
        $approved = $this->changeRequest->status === 'approved';
        $statusText = $approved ? 'Disetujui & Diterapkan' : 'Ditolak';
        $statusColor = $approved ? '#15803d' : '#b91c1c';
        $noteHtml = $this->changeRequest->admin_note
            ? '<p style="margin-top: 12px;"><strong>Catatan Pengurus:</strong> '.e($this->changeRequest->admin_note).'</p>'
            : '';

        return new Content(
            htmlString: '
            <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; color: #1e293b;">
                <h2 style="color: #014081; margin-bottom: 12px;">'.$brandName.'</h2>
                <p>Halo <strong>'.$userName.'</strong>,</p>
                <p>Permohonan perubahan data penting Anda telah ditinjau oleh pengurus dengan status:
                    <strong style="color: '.$statusColor.';">'.$statusText.'</strong>
                </p>
                <div style="background: #f4f8fc; border: 1px solid #e1e9f2; border-radius: 10px; padding: 14px; margin: 16px 0;">
                    <p style="margin: 0 0 6px;"><strong>Bidang Data:</strong> '.$fieldLabel.'</p>
                    <p style="margin: 0 0 6px;"><strong>Data Sebelumnya:</strong> '.$oldValue.'</p>
                    <p style="margin: 0;"><strong>Data Diajukan:</strong> '.$newValue.'</p>
                    '.$noteHtml.'
                </div>
                <p style="font-size: 13px; color: #5b6b7f;">Terima kasih telah menjaga keakuratan data keanggotaan Anda.</p>
            </div>'
        );
    }
}
