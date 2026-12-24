declare module 'yoastseo' {
    export class Paper {
        constructor(
            text: string,
            attributes?: {
                keyword?: string;
                synonyms?: string;
                description?: string;
                title?: string;
                titleWidth?: number;
                slug?: string;
                locale?: string;
                permalink?: string;
                date?: string;
                textTitle?: string;
                providedImages?: Array<{
                    src: string;
                    alt?: string;
                }>;
            }
        );
        getText(): string;
        getKeyword(): string;
        getTitle(): string;
        getDescription(): string;
        getSlug(): string;
        getLocale(): string;
    }

    export class AssessmentResult {
        _identifier: string;
        score: number;
        text: string;
        marks: unknown[];
        getScore(): number;
        getText(): string;
        getIdentifier(): string;
        hasScore(): boolean;
    }

    export class Assessor {
        constructor(researcher: unknown, options?: Record<string, unknown>);
        assess(paper: Paper): void;
        getValidResults(): AssessmentResult[];
        calculateOverallScore(): number;
    }

    export class SeoAssessor extends Assessor {}
    export class ContentAssessor extends Assessor {}

    export const interpreters: {
        scoreToRating(score: number): 'bad' | 'ok' | 'good' | 'feedback' | 'error';
    };

    export const helpers: {
        measureTextWidth(text: string): number;
    };
}

declare module 'yoastseo/build/languageProcessing/languages/id/Researcher.js' {
    export default class IndonesianResearcher {
        constructor(paper: unknown);
    }
}

declare module 'yoastseo/build/languageProcessing/languages/en/Researcher.js' {
    export default class EnglishResearcher {
        constructor(paper: unknown);
    }
}
