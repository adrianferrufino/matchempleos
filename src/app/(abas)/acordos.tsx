import type { Metadata } from 'expo-router/server';
import CircleX from 'lucide-react-native/icons/circle-x';
import Handshake from 'lucide-react-native/icons/handshake';
import MessageCircle from 'lucide-react-native/icons/message-circle';
import { StyleSheet, Text } from 'react-native';

import { PagedList } from '@/components/job/lists';
import { useJobTexts } from '@/components/job/texts';
import { LinkRow, Moment } from '@/components/link-row';
import { LoadingScreen, Screen } from '@/components/screen';
import { TabBar } from '@/components/tab-bar';
import { LanguageButton, TopBar } from '@/components/top-bar';
import { useLanguage } from '@/i18n';
import { pt } from '@/i18n/pt';
import { stateOf, useDeals } from '@/lib/deals';
import { useUnreadDeals } from '@/lib/jobs';
import { useAccount, useSession } from '@/lib/session';
import { colors, text } from '@/theme';

export function generateMetadata(): Metadata {
  return { title: pt.tabs.deals };
}

const icons = { open: MessageCircle, agreed: Handshake, ended: CircleX };

function Deals() {
  const { t } = useLanguage();
  const texts = useJobTexts();
  const { userId, profile } = useAccount();
  const deals = useDeals();
  const unread = useUnreadDeals();
  return (
    <Screen narrow title={t('tabs.deals')} bar={<TabBar />}>
      <TopBar>
        <Text role="heading" aria-level={1} style={text.title}>
          {t('tabs.deals')}
        </Text>
        <LanguageButton />
      </TopBar>
      <PagedList query={deals} empty={t(profile.role === 'worker' ? 'deals.noneWorker' : 'deals.noneEmployer')}>
        {(deal) => (
          <LinkRow
            key={deal.id}
            href={{ pathname: '/negociacao', params: { id: deal.id } }}
            icon={icons[deal.status]}
            unread={unread.includes(deal.id)}
          >
            <Text style={text.heading}>{deal.other_name}</Text>
            <Text style={text.body}>{texts.title(deal.jobs)}</Text>
            <Text style={[styles.state, deal.status !== 'ended' && styles.active]}>
              {t(`deals.${stateOf(deal, userId)}`)}
            </Text>
            <Moment instant={deal.updated_at} unread={unread.includes(deal.id)} />
          </LinkRow>
        )}
      </PagedList>
    </Screen>
  );
}

export default function DealsScreen() {
  const { session } = useSession();
  return session.status === 'ready' ? <Deals /> : <LoadingScreen />;
}

const styles = StyleSheet.create({
  state: { ...text.small, fontWeight: '700' },
  active: { color: colors.primary },
});
