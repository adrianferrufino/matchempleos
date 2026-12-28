import { useFocusEffect } from 'expo-router';
import type { Metadata } from 'expo-router/server';
import Briefcase from 'lucide-react-native/icons/briefcase';
import CircleX from 'lucide-react-native/icons/circle-x';
import Heart from 'lucide-react-native/icons/heart';
import Users from 'lucide-react-native/icons/users';
import { useCallback } from 'react';
import { StyleSheet, Text } from 'react-native';

import { useJobTexts } from '@/components/job/texts';
import { LinkRow } from '@/components/link-row';
import { Notice, QueryView } from '@/components/query-view';
import { LoadingScreen, Screen } from '@/components/screen';
import { TabBar } from '@/components/tab-bar';
import { LanguageButton, TopBar } from '@/components/top-bar';
import { useLanguage } from '@/i18n';
import { pt } from '@/i18n/pt';
import { markNoticesRead, useNotices } from '@/lib/jobs';
import { useSession } from '@/lib/session';
import { colors, text } from '@/theme';

export function generateMetadata(): Metadata {
  return { title: pt.tabs.notices };
}

const icons = { new_job: Briefcase, workers_found: Users, interest: Heart, job_closed: CircleX };

function Notices() {
  const { t } = useLanguage();
  const texts = useJobTexts();
  const notices = useNotices();

  // Siguen resaltados mientras se miran, y se dan por leídos al salir de esta pantalla.
  useFocusEffect(useCallback(() => () => void markNoticesRead(), []));

  return (
    <Screen narrow title={t('tabs.notices')} bar={<TabBar />}>
      <TopBar>
        <Text role="heading" aria-level={1} style={text.title}>
          {t('tabs.notices')}
        </Text>
        <LanguageButton />
      </TopBar>
      <QueryView query={notices}>
        {(rows) =>
          rows.length ? (
            rows.map(({ id, kind, count, job_id, jobs: job, worker_profiles: worker, created_at, read_at }) => (
              <LinkRow
                key={id}
                href={{ pathname: '/trabalho', params: { id: job_id } }}
                icon={icons[kind]}
                unread={!read_at}
              >
                <Text style={text.body}>
                  {t(`notices.${kind}`, {
                    count,
                    job: texts.title(job),
                    name: worker?.profiles?.full_name ?? t('notices.someone'),
                  })}
                </Text>
                <Text style={text.small}>
                  {!read_at && <Text style={styles.unread}>{t('notices.unread')} · </Text>}
                  {texts.moment(created_at)}
                </Text>
              </LinkRow>
            ))
          ) : (
            <Notice>{t('notices.none')}</Notice>
          )
        }
      </QueryView>
    </Screen>
  );
}

export default function NoticesScreen() {
  const { session } = useSession();
  return session.status === 'ready' ? <Notices /> : <LoadingScreen />;
}

const styles = StyleSheet.create({
  unread: { color: colors.primary, fontWeight: '700' },
});
