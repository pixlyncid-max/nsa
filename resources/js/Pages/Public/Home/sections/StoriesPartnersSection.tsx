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

    const defaultPartners: PartnerItem[] = [
        { id: 101, name: 'Kementerian Kelautan & Perikanan', type: 'Regulator & Pembina' },
        { id: 102, name: 'Fakultas Perikanan IPB', type: 'Riset Budidaya' },
        { id: 103, name: 'Balai Riset Budidaya Air Tawar', type: 'Pemuliaan Benih' },
        { id: 104, name: 'Himpunan Nelayan Seluruh Indonesia', type: 'Organisasi Profesi' },
        { id: 105, name: 'Masyarakat Akuakultur Indonesia', type: 'Mitra Keilmuan' },
        { id: 106, name: 'Asosiasi Rantai Dingin Bahari', type: 'Mitra Logistik' },
    ];

    const allPartners = partners.length > 0 ? partners : defaultPartners;

    return (
        <Section
            id="mitra-strategis"
            index="07"
            label={isEn ? 'Strategic Partners' : 'Mitra Strategis'}
            tone="white"
            bleed={false}
            className="!pb-8 sm:!pb-10"
        >
            <div className="text-center mb-6">
                <span className="text-xs font-bold uppercase tracking-wider text-slate">
                    {t('home.partners.heading')}
                </span>
            </div>

            <Marquee
                label={isEn ? 'Strategic Association Partners' : 'Mitra Strategis Asosiasi'}
                duration={40}
                gap={36}
                minItems={8}
            >
                {allPartners.map((partner) => (
                    <div
                        key={partner.id}
                        className="flex h-16 items-center gap-3 rounded-card border border-line bg-white px-5 shadow-xs transition-colors hover:border-ocean/40"
                    >
                        {partner.logo ? (
                            <img
                                src={partner.logo}
                                alt={partner.name}
                                className="h-8 w-8 object-contain grayscale hover:grayscale-0 transition duration-200"
                                loading="lazy"
                            />
                        ) : (
                            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-mist text-ocean">
                                <Building2 className="h-4 w-4" />
                            </span>
                        )}
                        <div className="max-w-[200px]">
                            <div className="truncate text-xs font-bold text-navy">
                                {partner.name}
                            </div>
                            <div className="truncate text-[10px] text-slate">
                                {partner.type}
                            </div>
                        </div>
                    </div>
                ))}
            </Marquee>
        </Section>
    );
}
