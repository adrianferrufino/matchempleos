import CircleX from 'lucide-react-native/icons/circle-x';
import Sparkles from 'lucide-react-native/icons/sparkles';

import { useLanguage } from '@/i18n';
import type { Offer } from '@/lib/jobs';
import { colors } from '@/theme';

import { Cell, JobCard } from './card';
import { OfferReasons } from './fit';

/** Un trabajo como lo ve un profesional: quién contrata, qué tan lejos queda y por qué combina. */
export function OfferCard({ offer, headingLevel }: { offer: Offer; headingLevel?: 1 }) {
  const { t } = useLanguage();
  return (
    <JobCard
      job={offer}
      headingLevel={headingLevel}
      by={offer.employer_name}
      reputation={offer.reputation}
      distance={offer.km ? t('fit.distance', { km: offer.km }) : t('fit.sameZone')}
      cell={
        offer.compatible ? (
          <Cell icon={Sparkles} title={t('fit.score', { score: offer.score })} detail={t('fit.scoreOf')} />
        ) : (
          <Cell icon={CircleX} color={colors.danger} title={t('offers.missing')} />
        )
      }
    >
      <OfferReasons offer={offer} />
    </JobCard>
  );
}
