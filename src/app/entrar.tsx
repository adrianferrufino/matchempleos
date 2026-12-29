import type { Metadata } from 'expo-router/server';
import { Text } from 'react-native';

import { Button } from '@/components/button';
import { Panel } from '@/components/form';
import { LoadingScreen, Screen } from '@/components/screen';
import { SignInForm } from '@/components/sign-in-form';
import { BackButton, LanguageButton, TopBar } from '@/components/top-bar';
import { useLanguage } from '@/i18n';
import { pt } from '@/i18n/pt';
import { useEmailLink } from '@/lib/auth';
import { text } from '@/theme';

export function generateMetadata(): Metadata {
  return { title: pt.auth.signIn };
}

/** También llega aquí el enlace que confirma el correo. */
export default function SignInScreen() {
  const { t } = useLanguage();
  const link = useEmailLink();
  if (link.opening) return <LoadingScreen label={t('auth.openingLink')} />;
  return (
    <Screen narrow title={t('auth.signIn')}>
      <TopBar>
        <BackButton />
        <LanguageButton />
      </TopBar>
      <Panel>
        <Text role="heading" aria-level={1} style={text.title}>
          {t('auth.signIn')}
        </Text>
        <SignInForm linkProblem={link.problem} />
        <Button kind="plain" label={t('auth.noAccount')} href="/criar-conta" />
      </Panel>
    </Screen>
  );
}
