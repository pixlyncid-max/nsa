<?php

namespace App\Mail;

use App\Enums\PostType;
use App\Models\Post;
use App\Support\Brand;
use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Str;

class NewArticlePublishedMail extends Mailable
{
    use Queueable, SerializesModels;

    public function __construct(public Post $post) {}

    public function envelope(): Envelope
    {
        $postType = $this->post->type instanceof PostType ? $this->post->type->value : (string) $this->post->type;
        $label = $postType === 'news' ? 'Berita Baru' : 'Artikel Baru';
        $brandShort = Brand::shortName();

        return new Envelope(
            subject: "{$label}: {$this->post->title} - {$brandShort}",
        );
    }

    public function content(): Content
    {
        $brandName = e(Brand::name());
        $postType = $this->post->type instanceof PostType ? $this->post->type->value : (string) $this->post->type;
        $label = $postType === 'news' ? 'Berita Baru' : 'Artikel Baru';
        $title = e($this->post->title);
        $excerpt = filled($this->post->excerpt)
            ? e(trim((string) $this->post->excerpt))
            : e(Str::limit(trim(strip_tags((string) $this->post->body)), 180));
        $path = $postType === 'news' ? "/berita/{$this->post->slug}" : "/artikel/{$this->post->slug}";
        $url = e(url($path));

        return new Content(
            htmlString: '
            <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; color: #1e293b;">
                <h2 style="color: #014081; margin-bottom: 12px;">'.$brandName.'</h2>
                <p style="font-size: 12px; text-transform: uppercase; color: #056ed4; font-weight: bold; margin-bottom: 4px;">'.$label.'</p>
                <h3 style="color: #0b1f36; margin-top: 0;">'.$title.'</h3>
                <p style="line-height: 1.6; color: #334155;">'.$excerpt.'</p>
                <p style="margin-top: 20px;">
                    <a href="'.$url.'" style="display: inline-block; background: #014081; color: #ffffff; text-decoration: none; padding: 10px 18px; border-radius: 8px; font-weight: bold; font-size: 14px;">
                        Baca Selengkapnya
                    </a>
                </p>
            </div>'
        );
    }
}
