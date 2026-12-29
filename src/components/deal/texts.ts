import { useJobTexts } from '@/components/job/texts';
import { useLanguage } from '@/i18n';
import { deadlineOf, type Deal } from '@/lib/deals';
import type { ActiveDeal } from '@/lib/jobs';
import { useAccount } from '@/lib/session';

/** Escribe los datos de una negociación en el idioma de la persona. */
export function useDealTexts() {
  const { t } = useLanguage();
  const texts = useJobTexts();
  const { role } = useAccount().profile;
  return {
    /** "Em negociação com Ana Souza". */
    title: ({ status, other_name: name }: ActiveDeal) =>
      t(status === 'agreed' ? 'deals.agreedWith' : 'deals.openWith', { name }),
    /** Hasta cuándo puede responder el profesional. */
    deadline: (deal: Deal) => {
      const deadline = deadlineOf(deal);
      const key = role === 'worker' ? 'terms.waitWorker' : 'terms.waitEmployer';
      return deadline && t(key, { name: deal.other_name, moment: texts.moment(deadline) });
    },
  };
}
