export type AssessmentStatus = 'red' | 'orange' | 'green' | 'gray';

export type AssessmentSource =
    | 'YoastSEO.js'
    | 'Custom SEO Check'
    | 'Database Check'
    | 'Unsupported';

export interface SeoAssessmentItem {
    id: string;
    title: string;
    status: AssessmentStatus;
    source: AssessmentSource;
    description: string;
    actualValue?: string;
    recommendation?: string;
    targetFieldId?: string;
    targetTab?: 'seo' | 'readability' | 'social' | 'schema' | 'news' | 'advanced';
}

export interface ContentMetrics {
    wordCount: number;
    characterCount: number;
    readingTimeMinutes: number;
    sentenceCount: number;
    paragraphCount: number;
    h1Count: number;
    h2Count: number;
    h3Count: number;
    internalLinksCount: number;
    externalLinksCount: number;
    imageCount: number;
    imagesWithAltCount: number;
    imagesMissingAltCount: number;
}

export interface KeyphraseUsageMatch {
    id: number;
    title: string;
    slug: string;
    type: string;
    status: string;
}

export interface KeyphraseUsageResult {
    checked: boolean;
    loading: boolean;
    used: boolean;
    count: number;
    posts: KeyphraseUsageMatch[];
    error?: string;
}

export interface SeoAnalysisReport {
    seoStatus: AssessmentStatus;
    seoScore: number | null;
    readabilityStatus: AssessmentStatus;
    readabilityScore: number | null;
    seoItems: SeoAssessmentItem[];
    readabilityItems: SeoAssessmentItem[];
    metrics: ContentMetrics;
    analyzerVersion: string;
    analyzedAt: string;
    language: 'id' | 'en';
    engineReady: boolean;
    engineError?: string;
}

export interface SeoFormState {
    focusKeyphrase: string;
    relatedKeyphrases: string[];
    seoTitle: string;
    slug: string;
    metaDescription: string;
    canonicalUrl: string;
    ogTitle: string;
    ogDescription: string;
    ogImage: string;
    twitterTitle: string;
    twitterDescription: string;
    twitterImage: string;
    robotsIndex: boolean;
    robotsFollow: boolean;
    robotsAdvanced: string;
    schemaType: 'NewsArticle' | 'Article' | 'BlogPosting';
    breadcrumbTitle: string;
}
