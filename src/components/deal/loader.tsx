import type { ReactNode } from 'react';

import { Notice, QueryView } from '@/components/query-view';
import { Screen } from '@/components/screen';
import { BackButton, LanguageButton, TopBar } from '@/components/top-bar';
import { useLanguage } from '@/i18n';
import { useDeal, usePerson, type Contact, type Deal } from '@/lib/deals';
import { useAccount } from '@/lib/session';

type DealLoaderProps = { id: string; title: string; children: (deal: Deal, contact: Contact) => ReactNode };

/** Pide una negociación y los datos de contacto que ya dio quien la mira. */
export function DealLoader({ id, title, children }: DealLoaderProps) {
  const { t } = useLanguage();
  const deal = useDeal(id);
  const me = usePerson(useAccount().userId);
  if (deal.data && me.data) {
    return children(deal.data, { phone: me.data.phone, address: deal.data.jobs.job_addresses?.address ?? '' });
  }
  return (
    <Screen narrow title={title}>
      <TopBar>
        <BackButton />
        <LanguageButton />
      </TopBar>
      <QueryView query={deal}>
        {(found) => (found ? <QueryView query={me}>{() => null}</QueryView> : <Notice>{t('deals.gone')}</Notice>)}
      </QueryView>
    </Screen>
  );
}
