import type { Metadata } from 'expo-router/server';
import { StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/button';
import { Panel, SaveProblem } from '@/components/form';
import { Notice, QueryView } from '@/components/query-view';
import { LoadingScreen, Screen } from '@/components/screen';
import { BackButton, LanguageButton, TopBar } from '@/components/top-bar';
import { useLanguage } from '@/i18n';
import { pt } from '@/i18n/pt';
import { useBlockedPeople, useUnblock } from '@/lib/safety';
import { useSession } from '@/lib/session';
import { bento, colors, spacing, text } from '@/theme';

export function generateMetadata(): Metadata {
  return { title: pt.blocks.title };
}

function BlockedPeople() {
  const { t } = useLanguage();
  const people = useBlockedPeople();
  const unblock = useUnblock();
  return (
    <Screen narrow title={t('blocks.title')}>
      <TopBar>
        <BackButton />
        <LanguageButton />
      </TopBar>
      <Panel>
        <Text role="heading" aria-level={1} style={text.title}>
          {t('blocks.title')}
        </Text>
        <Text style={text.body}>{t('blocks.text')}</Text>
        <SaveProblem error={unblock.error} />
      </Panel>
      <QueryView query={people}>
        {(found) =>
          found.length ? (
            found.map(({ user_id, name }) => (
              <View key={user_id} style={styles.person}>
                <Text style={styles.name}>{name}</Text>
                <Button
                  kind="plain"
                  label={t('blocks.unblock')}
                  aria-label={t('blocks.unblockPerson', { name })}
                  busy={unblock.isPending && unblock.variables === user_id}
                  onPress={() => unblock.mutate(user_id)}
                />
              </View>
            ))
          ) : (
            <Notice>{t('blocks.none')}</Notice>
          )
        }
      </QueryView>
    </Screen>
  );
}

export default function BlockedPeopleScreen() {
  const { session } = useSession();
  return session.status === 'ready' ? <BlockedPeople /> : <LoadingScreen />;
}

const styles = StyleSheet.create({
  person: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: spacing.s,
    padding: spacing.s,
    paddingLeft: spacing.l,
    borderRadius: bento.radius,
    backgroundColor: colors.sheet,
  },
  name: { ...text.heading, flexGrow: 1, flexShrink: 1, flexBasis: 120 },
});
