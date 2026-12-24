import type { ContentMetrics } from './types';

export function stripHtmlToText(html: string): string {
    return html
        .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, ' ')
        .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, ' ')
        .replace(/<[^>]+>/g, ' ')
        .replace(/&nbsp;/gi, ' ')
        .replace(/&amp;/gi, '&')
        .replace(/&lt;/gi, '<')
        .replace(/&gt;/gi, '>')
        .replace(/&quot;/gi, '"')
        .replace(/&#39;/gi, "'")
        .replace(/\s+/g, ' ')
        .trim();
}

export function extractContentMetrics(
    html: string,
    hasCoverImage: boolean,
    coverAlt: string
): ContentMetrics {
    const plain = stripHtmlToText(html);
    const words = plain ? plain.split(/\s+/).filter(Boolean) : [];
    const wordCount = words.length;
    const characterCount = plain.length;
    const readingTimeMinutes = wordCount > 0 ? Math.max(1, Math.ceil(wordCount / 200)) : 0;

    const sentences = plain
        .split(/[.!?]+(?:\s|$)/)
        .map((s) => s.trim())
        .filter((s) => s.length > 2);

    const h1Count = (html.match(/<h1\b[^>]*>/gi) || []).length;
    const h2Count = (html.match(/<h2\b[^>]*>/gi) || []).length;
    const h3Count = (html.match(/<h3\b[^>]*>/gi) || []).length;

    const pMatches = html.match(/<p\b[^>]*>[\s\S]*?<\/p>/gi) || [];
    const paragraphCount = pMatches.filter((p) => stripHtmlToText(p).length > 0).length || (wordCount > 0 ? 1 : 0);

    const anchorMatches = html.matchAll(/<a\b[^>]*href=["']([^"']+)["'][^>]*>/gi);
    let internalLinksCount = 0;
    let externalLinksCount = 0;

    for (const match of anchorMatches) {
        const href = (match[1] || '').trim();
        if (!href || href.startsWith('#') || href.startsWith('mailto:') || href.startsWith('tel:')) {
            continue;
        }
        if (
            href.startsWith('/') ||
            href.includes('nsa.or.id') ||
            (typeof window !== 'undefined' && href.startsWith(window.location.origin))
        ) {
            internalLinksCount += 1;
        } else if (/^https?:\/\//i.test(href)) {
            externalLinksCount += 1;
        }
    }

    const imgMatches = [...html.matchAll(/<img\b([^>]*)>/gi)];
    let inlineWithAlt = 0;
    let inlineMissingAlt = 0;

    for (const match of imgMatches) {
        const attrs = match[1] || '';
        const altMatch = attrs.match(/\balt=["']([^"']*)["']/i);
        if (altMatch && altMatch[1].trim().length > 0) {
            inlineWithAlt += 1;
        } else {
            inlineMissingAlt += 1;
        }
    }

    const coverCount = hasCoverImage ? 1 : 0;
    const coverHasAlt = hasCoverImage && coverAlt.trim().length > 0 ? 1 : 0;
    const coverMissingAlt = hasCoverImage && coverAlt.trim().length === 0 ? 1 : 0;

    return {
        wordCount,
        characterCount,
        readingTimeMinutes,
        sentenceCount: sentences.length,
        paragraphCount,
        h1Count,
        h2Count,
        h3Count,
        internalLinksCount,
        externalLinksCount,
        imageCount: imgMatches.length + coverCount,
        imagesWithAltCount: inlineWithAlt + coverHasAlt,
        imagesMissingAltCount: inlineMissingAlt + coverMissingAlt,
    };
}

/**
 * Bangun HTML lengkap dengan gambar sampul (jika belum ada di isi) agar YoastSEO.js
 * dapat mengevaluasi keberadaan gambar dan alt text secara akurat.
 */
export function buildHtmlForAnalysis(
    bodyHtml: string,
    coverPreview: string | null,
    coverAlt: string
): string {
    const trimmed = (bodyHtml || '').trim();
    if (!coverPreview) {
        return trimmed;
    }

    const escapedAlt = coverAlt
        .replace(/&/g, '&amp;')
        .replace(/"/g, '&quot;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');
    const coverImgTag = `<p><img src="${coverPreview}" alt="${escapedAlt}" /></p>`;
    return `${coverImgTag}\n${trimmed}`;
}
