import { Button } from '@/components/button';
import { useLanguage } from '@/i18n';
import type { Deal } from '@/lib/deals';
import { isOpen } from '@/lib/jobs';
import { useAccount } from '@/lib/session';

import { useDealTexts } from './texts';

/** Lo que queda por hacer cuando ya no se negocia: elegir a otra persona si no hubo trabajo, y calificar. */
export function NextSteps({ deal }: { deal: Deal }) {
  const { t } = useLanguage();
  const texts = useDealTexts();
  const { role } = useAccount().profile;
  return (
    <>
      {role === 'employer' && deal.status === 'ended' && isOpen(deal.jobs) && (
        <Button label={t('choice.another')} href={{ pathname: '/trabalho', params: { id: deal.job_id } }} />
      )}
      {deal.rate_until && (
        <Button
          kind={deal.cancelled_by ? 'plain' : 'main'}
          label={t('rating.rate', { name: texts.nameOf(deal) })}
          href={{ pathname: '/avaliar', params: { id: deal.id } }}
        />
      )}
    </>
  );
}
