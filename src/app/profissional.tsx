import { useQuery } from '@tanstack/react-query';
import { useLocalSearchParams } from 'expo-router';
import type { Metadata } from 'expo-router/server';
import { StyleSheet, View } from 'react-native';

import { Bento, Half, Row } from '@/components/bento';
import { ChooseWorker } from '@/components/deal/choose';
import { IdentityTile } from '@/components/profile/identity';
import { AvailabilityTile, SkillsTile, ZoneTile } from '@/components/profile/tiles';
import { Notice, QueryView } from '@/components/query-view';
import { ReportLink } from '@/components/report-link';
import { ReputationTile } from '@/components/reputation';
import { LoadingScreen, Screen } from '@/components/screen';
import { BackButton, LanguageButton, TopBar } from '@/components/top-bar';
import { useLanguage } from '@/i18n';
import { pt } from '@/i18n/pt';
import { useOwnJob } from '@/lib/jobs';
import { fetchProfile } from '@/lib/profile';
import { useSession } from '@/lib/session';
import { server } from '@/lib/supabase';
import { spacing } from '@/theme';

export function generateMetadata(): Metadata {
  return { title: pt.profile.worker };
}

/** El perfil de un profesional interesado, como lo ve quien publicó el trabajo. */
function WorkerPage({ id, jobId }: { id: string; jobId?: string }) {
  const { t } = useLanguage();
  const query = useQuery({ queryKey: ['profile', id], queryFn: () => fetchProfile(server(), id) });
  const job = useOwnJob(jobId).data;
  return (
    <Screen
      title={t('profile.worker')}
      footer={
        query.data &&
        job && (
          <View style={styles.actions}>
            <ChooseWorker job={job} workerId={id} name={query.data.fullName} />
          </View>
        )
      }
    >
      <TopBar>
        <BackButton />
        <LanguageButton />
      </TopBar>
      <QueryView query={query}>
        {(profile) =>
          profile ? (
            <>
              <Bento>
                <Half>
                  <IdentityTile profile={profile} />
                  <ReputationTile userId={id} />
                </Half>
                <Half>
                  <Row>
                    <SkillsTile profile={profile} />
                    <>
                      <ZoneTile profile={profile} />
                      <AvailabilityTile profile={profile} />
                    </>
                  </Row>
                </Half>
              </Bento>
              <ReportLink target="worker" id={id} personId={id} />
            </>
          ) : (
            <Notice>{t('profile.gone')}</Notice>
          )
        }
      </QueryView>
    </Screen>
  );
}

export default function WorkerScreen() {
  // `trabalho` es el empleo para el que se lo está mirando.
  const { id = '', trabalho } = useLocalSearchParams<{ id: string; trabalho?: string }>();
  const { session } = useSession();
  return session.status === 'ready' ? <WorkerPage id={id} jobId={trabalho} /> : <LoadingScreen />;
}

const styles = StyleSheet.create({
  actions: { gap: spacing.s },
});
