import { useLocalSearchParams } from 'expo-router';
import type { Metadata } from 'expo-router/server';

import { OfferPage } from '@/components/job/offer-page';
import { OwnJobPage } from '@/components/job/own-job-page';
import { LoadingScreen } from '@/components/screen';
import { pt } from '@/i18n/pt';
import { useSession } from '@/lib/session';

export function generateMetadata(): Metadata {
  return { title: pt.job.title };
}

// El trabajo va en `?id=` y no en la ruta, porque la web se publica como páginas fijas.
export default function JobScreen() {
  const { id = '' } = useLocalSearchParams<{ id: string }>();
  const { session } = useSession();
  if (session.status !== 'ready') return <LoadingScreen />;
  return session.profile.role === 'worker' ? <OfferPage id={id} /> : <OwnJobPage id={id} />;
}
