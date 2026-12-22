import Marquee from '@/Components/layout/Marquee';
import Section from '@/Components/layout/Section';
import { useCopy } from '@/hooks/useCopy';
import { useLocale } from '@/lib/lroute';
import { Building2 } from 'lucide-react';

export interface PartnerItem {
    id: number;
    name: string;
    type: string;
    logo?: string | null;
    url?: string | null;
}

interface StoriesPartnersProps {
    partners?: PartnerItem[];
}

export default function StoriesPartnersSection({
    partners = [],
}: StoriesPartnersProps) {
    const { isEn } = useLocale();
    const { t } = useCopy();

    const partnersWithLogo = partners.filter((p) => Boolean(p.logo));
    const displayPartners: PartnerItem[] =
        partnersWithLogo.length > 0 ? partnersWithLogo : partners;

    if (displayPartners.length === 0) {
        return null;
    }

    return (
        <Section
            id="mitra-strategis"
            index="07"
            label={isEn ? 'Our Partners' : 'Partner Kami'}
            tone="white"
            bleed={false}
            className="!pb-8 sm:!pb-10"
        >
            <div className="mb-8 text-center">
                <span className="text-xs font-bold uppercase tracking-wider text-slate">
                    {t('home.partners.heading')}
                </span>
            </div>

            <Marquee
                label={isEn ? 'Our Partners' : 'Partner Kami'}
                duration={40}
                gap={56}
                minItems={8}
            >
                {displayPartners.map((partner) => {
                    const logoEl = partner.logo ? (
                        <img
                            src={partner.logo}
                            alt={partner.name}
                            title={partner.name}
                            className="h-16 w-auto max-w-[240px] object-contain opacity-85 grayscale transition duration-200 hover:opacity-100 hover:grayscale-0 sm:h-20"
                            loading="lazy"
                        />
                    ) : (
                        <span
                            title={partner.name}
                            aria-label={partner.name}
                            className="flex h-14 w-14 items-center justify-center text-slate/60 sm:h-16 sm:w-16"
                        >
                            <Building2 className="h-8 w-8" />
                        </span>
                    );

                    return partner.url ? (
                        <a
                            key={partner.id}
                            href={partner.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={partner.name}
                            className="flex items-center justify-center px-2"
                        >
                            {logoEl}
                        </a>
                    ) : (
                        <div
                            key={partner.id}
                            className="flex items-center justify-center px-2"
                        >
                            {logoEl}
                        </div>
                    );
                })}
            </Marquee>
        </Section>
    );
}
