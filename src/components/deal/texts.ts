import { useJobTexts } from '@/components/job/texts';
import { useLanguage } from '@/i18n';
import { deadlineOf, stateOf, type Deal } from '@/lib/deals';
import { isFinished, type JobDeal } from '@/lib/jobs';
import { useAccount } from '@/lib/session';

/** Escribe los datos de una negociación en el idioma de la persona. */
export function useDealTexts() {
  const { t } = useLanguage();
  const texts = useJobTexts();
  const { userId, profile } = useAccount();
  const nameOf = ({ other_name: name }: Pick<JobDeal, 'other_name'>) => name ?? t('deals.deletedAccount');
  return {
    /** Con quién se negocia. Queda sin nombre si borró su cuenta. */
    nameOf,
    /** "Em negociação com Ana Souza". */
    title: (deal: JobDeal) => {
      const state = isFinished(deal) ? 'finishedWith' : deal.status === 'agreed' ? 'agreedWith' : 'openWith';
      return t(`deals.${state}`, { name: nameOf(deal) });
    },
    /** En qué está, y si falta calificar. */
    state: (deal: Deal) =>
      [t(`deals.${stateOf(deal, userId)}`), deal.rate_until && t('deals.canRate')].filter(Boolean).join(' · '),
    /** Hasta cuándo puede responder el profesional. */
    deadline: (deal: Deal) => {
      const deadline = deadlineOf(deal);
      const key = profile.role === 'worker' ? 'terms.waitWorker' : 'terms.waitEmployer';
      return deadline && t(key, { name: nameOf(deal), moment: texts.moment(deadline) });
    },
    /** Hasta cuándo se puede calificar a la otra persona, y cuándo se publica. */
    rating: (deal: Deal) =>
      deal.rate_until &&
      t(deal.cancelled_by ? 'rating.untilAlone' : 'rating.until', {
        name: nameOf(deal),
        day: texts.longDay(deal.rate_until),
      }),
  };
}
