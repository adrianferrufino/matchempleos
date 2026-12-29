import { useLocalSearchParams } from 'expo-router';
import type { Metadata } from 'expo-router/server';
import { StyleSheet, Text, View } from 'react-native';

import { Panel } from '@/components/form';
import { PagedList } from '@/components/job/lists';
import { useJobTexts } from '@/components/job/texts';
import { ReportLink } from '@/components/report-link';
import { ReputationLine } from '@/components/reputation';
import { LoadingScreen, Screen } from '@/components/screen';
import { StarRow } from '@/components/stars';
import { BackButton, LanguageButton, TopBar } from '@/components/top-bar';
import { useLanguage } from '@/i18n';
import { pt } from '@/i18n/pt';
import { useRatings, useReputation } from '@/lib/ratings';
import { useSession } from '@/lib/session';
import { spacing, text } from '@/theme';

export function generateMetadata(): Metadata {
  return { title: pt.rating.title };
}

/** Lo que opinaron de una persona. No dice quién lo escribió, y del día solo el mes. */
function Ratings({ userId }: { userId: string }) {
  const { t } = useLanguage();
  const texts = useJobTexts();
  const reputation = useReputation(userId);
  const ratings = useRatings(userId);
  return (
    <Screen narrow title={t('rating.title')}>
      <TopBar>
        <BackButton />
        <LanguageButton />
      </TopBar>
      <Panel>
        <Text role="heading" aria-level={1} style={text.title}>
          {t('rating.title')}
        </Text>
        <ReputationLine value={reputation.data ?? null} />
        <Text style={text.small}>{t('rating.rules')}</Text>
      </Panel>
      <PagedList query={ratings} empty={t('rating.none')}>
        {({ id, stars, comment, published_at }) => (
          <Panel key={id}>
            <View style={styles.header}>
              <StarRow value={stars} />
              <Text style={text.small}>{texts.formatDay(published_at, { month: 'long', year: 'numeric' })}</Text>
            </View>
            {!!comment && <Text style={text.body}>{comment}</Text>}
            <ReportLink target="rating" id={id} />
          </Panel>
        )}
      </PagedList>
    </Screen>
  );
}

export default function RatingsScreen() {
  const { id = '' } = useLocalSearchParams<{ id: string }>();
  const { session } = useSession();
  return session.status === 'ready' ? <Ratings userId={id} /> : <LoadingScreen />;
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.s,
  },
});
