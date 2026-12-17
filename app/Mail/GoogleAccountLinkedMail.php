<?php

namespace App\Mail;

use App\Models\User;
use App\Services\CopyService;
use App\Support\Brand;
use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class GoogleAccountLinkedMail extends Mailable
{
    use Queueable, SerializesModels;

    public function __construct(
        public User $user,
        public string $googleEmail,
        public bool $passwordCleared = false,
    ) {
        $this->locale($this->user->locale ?: app()->getLocale());
    }

    public function envelope(): Envelope
    {
        $locale = $this->resolveLocale();
        $brandShort = Brand::shortName();
        $subject = app(CopyService::class)->get(
            'emails.google_linked.subject',
            ['brand' => $brandShort],
            $locale
        );

        return new Envelope(
            subject: $subject ?: "Akun Google Dihubungkan ke {$brandShort}",
        );
    }

    public function content(): Content
    {
        $locale = $this->resolveLocale();
        $copy = app(CopyService::class);
        $brandName = e(Brand::name());
        $brandShort = e(Brand::shortName());
        $supportEmail = e(Brand::supportEmail());
        $linkedAt = now()->timezone('Asia/Jakarta')->format('d M Y, H:i').' WIB';
        $resetUrl = url('/forgot-password');

        $subtitle = e($copy->get('emails.google_linked.subtitle', [], $locale));
        $greeting = e($copy->get('emails.google_linked.greeting', ['name' => $this->user->name], $locale));
        $body = e($copy->get('emails.google_linked.body', [
            'email' => $this->googleEmail,
            'time' => $linkedAt,
        ], $locale));
        $passwordNotice = $this->passwordCleared
            ? '<p style="margin: 12px 0 0; color: #b45309; background: #fef3c7; padding: 10px 12px; border-radius: 8px; font-size: 13px;">'.e($copy->get('emails.google_linked.password_cleared', [], $locale)).'</p>'
            : '';
        $warning = e($copy->get('emails.google_linked.warning', [], $locale));
        $ctaLabel = e($copy->get('emails.google_linked.cta', [], $locale));
        $footerPrefix = $locale === 'en' ? 'DPP Secretariat' : 'Sekretariat DPP';

        return new Content(
            htmlString: '
            <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; color: #1e293b;">
                <div style="text-align: center; margin-bottom: 24px;">
                    <h2 style="color: #014081; margin: 0;">'.$brandName.'</h2>
                    <p style="color: #64748b; font-size: 14px; margin-top: 4px;">'.$subtitle.'</p>
                </div>
                <div style="background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 24px;">
                    <p><strong>'.$greeting.'</strong></p>
                    <p style="line-height: 1.6;">'.$body.'</p>
                    '.$passwordNotice.'
                    <p style="margin-top: 14px; font-size: 13px; color: #475569; line-height: 1.5;">'.$warning.'</p>
                    <div style="text-align: center; margin: 24px 0 8px;">
                        <a href="'.$resetUrl.'" style="display: inline-block; background-color: #056ED4; color: #ffffff; padding: 12px 24px; border-radius: 8px; text-decoration: none; font-weight: bold;">'.$ctaLabel.'</a>
                    </div>
                </div>
                <p style="font-size: 12px; color: #94a3b8; text-align: center; margin-top: 24px;">
                    '.$footerPrefix.' '.$brandShort.' · '.$supportEmail.'
                </p>
            </div>',
        );
    }

    private function resolveLocale(): string
    {
        return ($this->user->locale ?: app()->getLocale()) === 'en' ? 'en' : 'id';
    }
}
