import { useFocusEffect } from 'expo-router';
import type { Metadata } from 'expo-router/server';
import Briefcase from 'lucide-react-native/icons/briefcase';
import CircleX from 'lucide-react-native/icons/circle-x';
import FilePen from 'lucide-react-native/icons/file-pen';
import Heart from 'lucide-react-native/icons/heart';
import MessageCircle from 'lucide-react-native/icons/message-circle';
import Star from 'lucide-react-native/icons/star';
import Users from 'lucide-react-native/icons/users';
import { useCallback } from 'react';
import { Text } from 'react-native';

import { dealIcons } from '@/components/deal/icons';
import { useJobTexts } from '@/components/job/texts';
import { LinkRow, Moment } from '@/components/link-row';
import { PushCard } from '@/components/push-card';
import { Notice, QueryView } from '@/components/query-view';
import { LoadingScreen, Screen } from '@/components/screen';
import { TabBar } from '@/components/tab-bar';
import { LanguageButton, TopBar } from '@/components/top-bar';
import { useLanguage } from '@/i18n';
import { pt } from '@/i18n/pt';
import { markNoticesRead, useNotices } from '@/lib/jobs';
import { useAccount, useSession } from '@/lib/session';
import { text } from '@/theme';

export function generateMetadata(): Metadata {
  return { title: pt.tabs.notices };
}

const icons = {
  new_job: Briefcase,
  workers_found: Users,
  interest: Heart,
  job_closed: CircleX,
  message: MessageCircle,
  proposal: FilePen,
  rated: Star,
  ...dealIcons,
};

function Notices() {
  const { t } = useLanguage();
  const texts = useJobTexts();
  const { role } = useAccount().profile;
  const notices = useNotices();

  // Siguen resaltados mientras se miran, y se dan por leídos al salir. Los de una negociación, recién al abrirla.
  useFocusEffect(useCallback(() => () => void markNoticesRead(null), []));

  return (
    <Screen narrow title={t('tabs.notices')} bar={<TabBar />}>
      <TopBar>
        <Text role="heading" aria-level={1} style={text.title}>
          {t('tabs.notices')}
        </Text>
        <LanguageButton />
      </TopBar>
      <PushCard />
      <QueryView query={notices}>
        {(rows) =>
          rows.length ? (
            rows.map(({ id, kind, count, job_id, negotiation_id, jobs, deals, worker_profiles, created_at, read_at }) => (
              <LinkRow
                key={id}
                href={
                  negotiation_id
                    ? { pathname: '/negociacao', params: { id: negotiation_id } }
                    : { pathname: '/trabalho', params: { id: job_id } }
                }
                icon={icons[kind]}
                unread={!read_at}
              >
                <Text style={text.body}>
                  {t(kind === 'chosen' && role === 'employer' ? 'notices.youChose' : `notices.${kind}`, {
                    count,
                    job: texts.title(jobs),
                    name: deals?.other_name ?? worker_profiles?.profiles?.full_name ?? t('notices.someone'),
                  })}
                </Text>
                <Moment instant={created_at} unread={!read_at} />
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
