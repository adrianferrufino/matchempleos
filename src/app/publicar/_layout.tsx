import { Redirect, Stack, useGlobalSearchParams } from 'expo-router';

import { LoadingScreen } from '@/components/screen';
import { JobDraftProvider, newDraft } from '@/lib/job-draft';
import { useOwnJob } from '@/lib/jobs';
import { useSession } from '@/lib/session';

export default function PublishLayout() {
  const { session } = useSession();
  // `?parecido=` trae las condiciones de un trabajo anterior.
  const { parecido } = useGlobalSearchParams<{ parecido?: string }>();
  const similar = useOwnJob(parecido);
  if (session.status !== 'ready' || similar.isLoading) return <LoadingScreen />;
  if (session.profile.role !== 'employer') return <Redirect href="/trabalhos" />;
  const { zoneId } = session.profile;
  return (
    <JobDraftProvider initial={() => newDraft(zoneId, similar.data)}>
      <Stack screenOptions={{ headerShown: false }} />
    </JobDraftProvider>
  );
}
