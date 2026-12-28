import type { Metadata } from 'expo-router/server';

import { EmployerJobs } from '@/components/job/employer-jobs';
import { WorkerJobs } from '@/components/job/worker-jobs';
import { LoadingScreen } from '@/components/screen';
import { pt } from '@/i18n/pt';
import { useSession } from '@/lib/session';

export function generateMetadata(): Metadata {
  return { title: pt.tabs.jobs };
}

export default function JobsScreen() {
  const { session } = useSession();
  if (session.status !== 'ready') return <LoadingScreen />;
  return session.profile.role === 'worker' ? <WorkerJobs /> : <EmployerJobs />;
}
