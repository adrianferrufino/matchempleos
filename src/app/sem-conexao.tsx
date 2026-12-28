import type { Metadata } from 'expo-router/server';
import { Text } from 'react-native';

import { Button } from '@/components/button';
import { Panel } from '@/components/form';
import { Screen } from '@/components/screen';
import { useLanguage } from '@/i18n';
import { pt } from '@/i18n/pt';
import { signOut } from '@/lib/auth';
import { useSession } from '@/lib/session';
import { text } from '@/theme';

export function generateMetadata(): Metadata {
  return { title: pt.offline.title };
}

export default function OfflineScreen() {
  const { t } = useLanguage();
  const { session, retry } = useSession();
  return (
    <Screen narrow title={t('offline.title')}>
      <Panel>
        <Text role="heading" aria-level={1} style={text.title}>
          {t('offline.title')}
        </Text>
        <Text style={text.body}>{t('offline.text')}</Text>
        <Button label={t('common.tryAgain')} busy={session.status === 'loading'} onPress={retry} />
        <Button kind="plain" label={t('auth.signOut')} onPress={signOut} />
      </Panel>
    </Screen>
  );
}
