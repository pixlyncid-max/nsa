<?php

namespace App\Mail;

use App\Models\Order;
use App\Support\Brand;
use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class OrderStatusUpdatedMail extends Mailable
{
    use Queueable, SerializesModels;

    public function __construct(
        public Order $order,
        public string $statusLabel,
        public string $summaryMessage,
    ) {}

    public function envelope(): Envelope
    {
        $brandShort = Brand::shortName();

        return new Envelope(
            subject: "Pembaruan Pesanan #{$this->order->code} ({$this->statusLabel}) - {$brandShort}",
        );
    }

    public function content(): Content
    {
        $brandName = e(Brand::name());
        $buyerName = e($this->order->user?->name ?? 'Pelanggan');
        $orderCode = e($this->order->code);
        $statusLabel = e($this->statusLabel);
        $summary = e($this->summaryMessage);
        $total = 'Rp '.number_format((float) $this->order->total, 0, ',', '.');

        return new Content(
            htmlString: '
            <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; color: #1e293b;">
                <h2 style="color: #014081; margin-bottom: 12px;">'.$brandName.'</h2>
                <p>Halo <strong>'.$buyerName.'</strong>,</p>
                <p>'.$summary.'</p>
                <div style="background: #f4f8fc; border: 1px solid #e1e9f2; border-radius: 10px; padding: 14px; margin: 16px 0;">
                    <p style="margin: 0 0 6px;"><strong>Kode Pesanan:</strong> #'.$orderCode.'</p>
                    <p style="margin: 0 0 6px;"><strong>Status Terbaru:</strong> '.$statusLabel.'</p>
                    <p style="margin: 0;"><strong>Total Pesanan:</strong> '.$total.'</p>
                </div>
                <p style="font-size: 13px; color: #5b6b7f;">Anda dapat memantau detail pesanan melalui halaman akun Anda.</p>
            </div>'
        );
    }
}
