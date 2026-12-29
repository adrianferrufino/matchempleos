import { Redirect, useLocalSearchParams } from 'expo-router';
import type { Metadata } from 'expo-router/server';

import { DealLoader } from '@/components/deal/loader';
import { ProposalForm } from '@/components/deal/proposal-form';
import { LoadingScreen } from '@/components/screen';
import { useLanguage } from '@/i18n';
import { pt } from '@/i18n/pt';
import { useSession } from '@/lib/session';

export function generateMetadata(): Metadata {
  return { title: pt.terms.propose };
}

export default function ProposalScreen() {
  const { t } = useLanguage();
  const { id = '' } = useLocalSearchParams<{ id: string }>();
  const { session } = useSession();
  if (session.status !== 'ready') return <LoadingScreen />;
  return (
    <DealLoader id={id} title={t('terms.propose')}>
      {(deal, contact) =>
        deal.status === 'open' ? (
          <ProposalForm deal={deal} contact={contact} />
        ) : (
          <Redirect href={{ pathname: '/condicoes', params: { id } }} />
        )
      }
    </DealLoader>
  );
}
