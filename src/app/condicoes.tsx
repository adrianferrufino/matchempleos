import { useLocalSearchParams } from 'expo-router';
import type { Metadata } from 'expo-router/server';

import { DealLoader } from '@/components/deal/loader';
import { Terms } from '@/components/deal/terms';
import { LoadingScreen } from '@/components/screen';
import { useLanguage } from '@/i18n';
import { pt } from '@/i18n/pt';
import { useSession } from '@/lib/session';

export function generateMetadata(): Metadata {
  return { title: pt.terms.title };
}

/** Las condiciones de una negociación: para aceptarlas, o para consultarlas cuando ya hay acuerdo. */
export default function TermsScreen() {
  const { t } = useLanguage();
  const { id = '' } = useLocalSearchParams<{ id: string }>();
  const { session } = useSession();
  if (session.status !== 'ready') return <LoadingScreen />;
  return (
    <DealLoader id={id} title={t('terms.title')}>
      {(deal, contact) => <Terms deal={deal} contact={contact} />}
    </DealLoader>
  );
}
