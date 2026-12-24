import axios from 'axios';
import { useEffect, useRef, useState } from 'react';
import { extractContentMetrics } from '@/services/seo/contentExtractor';
import { ANALYZER_VERSION, analyzeWithYoast } from '@/services/seo/yoastAnalyzer';
import type { KeyphraseUsageResult, SeoAnalysisReport } from '@/services/seo/types';

interface UseSeoAnalysisParams {
    postId?: number | null;
    title: string;
    seoTitle: string;
    slug: string;
    metaDescription: string;
    excerpt: string;
    body: string;
    focusKeyphrase: string;
    relatedKeyphrases: string[];
    contentLanguage: 'id' | 'en';
    coverPreview: string | null;
    coverAlt: string;
    canonicalUrl: string;
}

const INITIAL_USAGE: KeyphraseUsageResult = {
    checked: false,
    loading: false,
    used: false,
    count: 0,
    posts: [],
};

export function useSeoAnalysis(params: UseSeoAnalysisParams): {
    report: SeoAnalysisReport;
    analyzing: boolean;
} {
    const [keyphraseUsage, setKeyphraseUsage] = useState<KeyphraseUsageResult>(INITIAL_USAGE);
    const [analyzing, setAnalyzing] = useState(false);
    const [report, setReport] = useState<SeoAnalysisReport>(() => ({
        seoStatus: 'gray',
        seoScore: null,
        readabilityStatus: 'gray',
        readabilityScore: null,
        seoItems: [],
        readabilityItems: [],
        metrics: extractContentMetrics(
            params.body,
            Boolean(params.coverPreview),
            params.coverAlt
        ),
        analyzerVersion: ANALYZER_VERSION,
        analyzedAt: '',
        language: params.contentLanguage,
        engineReady: true,
    }));

    const analysisRunId = useRef(0);
    const keyphraseRunId = useRef(0);

    // Pemeriksaan database untuk focus keyphrase (debounce 650ms)
    const trimmedKeyphrase = params.focusKeyphrase.trim();
    const effectiveUsage = trimmedKeyphrase ? keyphraseUsage : INITIAL_USAGE;

    useEffect(() => {
        if (!trimmedKeyphrase) {
            return;
        }

        const currentRun = ++keyphraseRunId.current;
        const timer = window.setTimeout(async () => {
            setKeyphraseUsage((prev) => ({ ...prev, loading: true, error: undefined }));
            try {
                const res = await axios.post<{
                    used: boolean;
                    count: number;
                    posts: Array<{
                        id: number;
                        title: string;
                        slug: string;
                        type: string;
                        status: string;
                    }>;
                }>('/admin/pos/cek-keyphrase', {
                    keyphrase: trimmedKeyphrase,
                    exclude_id: params.postId ?? undefined,
                });

                if (keyphraseRunId.current !== currentRun) return;
                setKeyphraseUsage({
                    checked: true,
                    loading: false,
                    used: Boolean(res.data?.used),
                    count: Number(res.data?.count ?? 0),
                    posts: Array.isArray(res.data?.posts) ? res.data.posts : [],
                });
            } catch {
                if (keyphraseRunId.current !== currentRun) return;
                setKeyphraseUsage({
                    checked: false,
                    loading: false,
                    used: false,
                    count: 0,
                    posts: [],
                    error: 'Gagal memeriksa riwayat frasa kunci di server.',
                });
            }
        }, 650);

        return () => window.clearTimeout(timer);
    }, [trimmedKeyphrase, params.postId]);

    // Analisis YoastSEO.js real-time (debounce 600ms + anti race-condition)
    useEffect(() => {
        const currentRun = ++analysisRunId.current;

        const timer = window.setTimeout(async () => {
            setAnalyzing(true);
            const result = await analyzeWithYoast({
                title: params.title,
                seoTitle: params.seoTitle,
                slug: params.slug,
                metaDescription: params.metaDescription,
                excerpt: params.excerpt,
                body: params.body,
                focusKeyphrase: params.focusKeyphrase,
                relatedKeyphrases: params.relatedKeyphrases,
                contentLanguage: params.contentLanguage,
                coverPreview: params.coverPreview,
                coverAlt: params.coverAlt,
                canonicalUrl: params.canonicalUrl,
                keyphraseUsage: effectiveUsage,
            });

            if (analysisRunId.current !== currentRun) return;
            setReport(result);
            setAnalyzing(false);
        }, 600);

        return () => window.clearTimeout(timer);
    }, [
        params.title,
        params.seoTitle,
        params.slug,
        params.metaDescription,
        params.excerpt,
        params.body,
        params.focusKeyphrase,
        params.relatedKeyphrases,
        params.contentLanguage,
        params.coverPreview,
        params.coverAlt,
        params.canonicalUrl,
        effectiveUsage,
    ]);

    return { report, analyzing };
}
