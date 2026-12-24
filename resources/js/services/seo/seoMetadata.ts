import { stripHtmlToText } from './contentExtractor';

export const SITE_ORIGIN = 'https://nsa.or.id';
export const SITE_NAME = 'Nusantara Sustainable Aquatic';
export const SITE_SHORT_NAME = 'NSA';
export const DEFAULT_SOCIAL_IMAGE = `${SITE_ORIGIN}/images/brand/logo-navbar@3x.png`;

export function slugifyText(value: string): string {
    return value
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9\s-]/g, '')
        .trim()
        .replace(/\s+/g, '-')
        .replace(/-+/g, '-');
}

export function estimateTitlePixels(text: string): number {
    if (!text) return 0;
    if (typeof document !== 'undefined') {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        if (ctx) {
            ctx.font = '20px Arial, sans-serif';
            return Math.round(ctx.measureText(text).width);
        }
    }
    return Math.round(text.length * 9.5);
}

export function buildDefaultSeoTitle(title: string): string {
    const clean = title.trim();
    if (!clean) return '';
    const withBrand = `${clean} | ${SITE_SHORT_NAME}`;
    return withBrand.length <= 65 ? withBrand : clean;
}

export function buildNaturalExcerpt(excerpt: string, bodyHtml: string, maxLength = 158): string {
    const source = (excerpt.trim() || stripHtmlToText(bodyHtml)).trim();
    if (!source) return '';
    if (source.length <= maxLength) return source;
    const sliced = source.slice(0, maxLength);
    const lastSpace = sliced.lastIndexOf(' ');
    return `${(lastSpace > 80 ? sliced.slice(0, lastSpace) : sliced).trim()}...`;
}

export function formatMakassarIso(dateTimeLocal: string | null | undefined): string {
    if (!dateTimeLocal || !dateTimeLocal.trim()) {
        const now = new Date();
        const utcMs = now.getTime() + now.getTimezoneOffset() * 60000;
        const wita = new Date(utcMs + 8 * 3600000);
        const pad = (n: number) => String(n).padStart(2, '0');
        return `${wita.getFullYear()}-${pad(wita.getMonth() + 1)}-${pad(wita.getDate())}T${pad(wita.getHours())}:${pad(wita.getMinutes())}:00+08:00`;
    }

    const trimmed = dateTimeLocal.trim();
    if (/[+-]\d{2}:\d{2}$|Z$/i.test(trimmed)) {
        return trimmed;
    }

    if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(trimmed)) {
        return `${trimmed}:00+08:00`;
    }

    if (/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}(:\d{2})?$/.test(trimmed)) {
        const normalized = trimmed.replace(' ', 'T');
        return normalized.length === 16 ? `${normalized}:00+08:00` : `${normalized}+08:00`;
    }

    return trimmed;
}

export function buildJsonLdPreview(params: {
    schemaType: 'NewsArticle' | 'Article' | 'BlogPosting';
    canonicalUrl: string;
    headline: string;
    description: string;
    imageUrl: string | null;
    publisherName: string;
    publishedAt: string;
    section: string;
    tags: string;
    contentLanguage: string;
    breadcrumbTitle: string;
    type: string;
}): { article: Record<string, unknown>; breadcrumb: Record<string, unknown>; organization: Record<string, unknown> } {
    const langPrefix = params.contentLanguage === 'en' ? '/en' : '';
    const isNews = params.type === 'news';
    const sectionUrl = `${SITE_ORIGIN}${langPrefix}${isNews ? '/berita' : '/artikel'}`;
    const sectionLabel = isNews
        ? params.contentLanguage === 'en' ? 'News' : 'Berita'
        : params.contentLanguage === 'en' ? 'Articles' : 'Artikel';

    const authorName = params.publisherName.trim() || SITE_NAME;
    const isTeam = /^(tim\s+)?redaksi/i.test(authorName) || !params.publisherName.trim();
    const publishedIso = formatMakassarIso(params.publishedAt);
    const keywords = params.tags
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean);

    const absoluteImage = params.imageUrl
        ? /^https?:\/\//i.test(params.imageUrl)
            ? params.imageUrl
            : `${SITE_ORIGIN}/${params.imageUrl.replace(/^\/+/, '')}`
        : null;

    const article: Record<string, unknown> = {
        '@context': 'https://schema.org',
        '@type': params.schemaType,
        '@id': `${params.canonicalUrl}#article`,
        mainEntityOfPage: {
            '@type': 'WebPage',
            '@id': params.canonicalUrl,
        },
        headline: params.headline || 'Judul Konten NSA',
        description: params.description || 'Deskripsi konten Nusantara Sustainable Aquatic.',
        ...(absoluteImage ? { image: [absoluteImage] } : {}),
        author: isTeam
            ? { '@type': 'Organization', name: authorName, url: SITE_ORIGIN }
            : { '@type': 'Person', name: authorName, url: params.canonicalUrl },
        publisher: {
            '@type': 'Organization',
            name: SITE_NAME,
            url: SITE_ORIGIN,
            logo: {
                '@type': 'ImageObject',
                url: `${SITE_ORIGIN}/images/brand/logo-navbar@3x.png`,
                width: 318,
                height: 120,
            },
        },
        datePublished: publishedIso,
        dateModified: publishedIso,
        articleSection: params.section || sectionLabel,
        ...(keywords.length > 0 ? { keywords } : {}),
        inLanguage: params.contentLanguage === 'en' ? 'en-US' : 'id-ID',
        isAccessibleForFree: true,
    };

    const breadcrumb: Record<string, unknown> = {
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: [
            {
                '@type': 'ListItem',
                position: 1,
                name: params.contentLanguage === 'en' ? 'Home' : 'Beranda',
                item: `${SITE_ORIGIN}${langPrefix || '/'}`,
            },
            {
                '@type': 'ListItem',
                position: 2,
                name: sectionLabel,
                item: sectionUrl,
            },
            {
                '@type': 'ListItem',
                position: 3,
                name: params.breadcrumbTitle.trim() || params.headline || 'Judul Konten',
                item: params.canonicalUrl,
            },
        ],
    };

    const organization: Record<string, unknown> = {
        '@context': 'https://schema.org',
        '@type': 'Organization',
        name: SITE_NAME,
        alternateName: SITE_SHORT_NAME,
        url: SITE_ORIGIN,
        logo: `${SITE_ORIGIN}/images/brand/logo-navbar@3x.png`,
    };

    return { article, breadcrumb, organization };
}
