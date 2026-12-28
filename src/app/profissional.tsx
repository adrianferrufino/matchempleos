import { useQuery } from '@tanstack/react-query';
import { useLocalSearchParams } from 'expo-router';
import type { Metadata } from 'expo-router/server';
import { Text } from 'react-native';

import { Bento, Half, Row } from '@/components/bento';
import { IdentityTile } from '@/components/profile/identity';
import { AvailabilityTile, SkillsTile, ZoneTile } from '@/components/profile/tiles';
import { Notice, QueryView } from '@/components/query-view';
import { LoadingScreen, Screen } from '@/components/screen';
import { BackButton, LanguageButton, TopBar } from '@/components/top-bar';
import { useLanguage } from '@/i18n';
import { pt } from '@/i18n/pt';
import { fetchProfile } from '@/lib/profile';
import { useSession } from '@/lib/session';
import { server } from '@/lib/supabase';
import { text } from '@/theme';

export function generateMetadata(): Metadata {
  return { title: pt.profile.worker };
}

/** El perfil de un profesional interesado, como lo ve quien publicó el trabajo. */
function WorkerPage({ id }: { id: string }) {
  const { t } = useLanguage();
  const query = useQuery({ queryKey: ['profile', id], queryFn: () => fetchProfile(server(), id) });
  return (
    <Screen title={t('profile.worker')}>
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
              <Text style={text.small}>{t('profile.choosing')}</Text>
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
  const { id = '' } = useLocalSearchParams<{ id: string }>();
  const { session } = useSession();
  return session.status === 'ready' ? <WorkerPage id={id} /> : <LoadingScreen />;
}
