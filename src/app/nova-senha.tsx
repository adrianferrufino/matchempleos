import { router } from 'expo-router';
import type { Metadata } from 'expo-router/server';
import { useState } from 'react';
import { Text } from 'react-native';

import { Button } from '@/components/button';
import { Panel, PasswordField, ProblemText } from '@/components/form';
import { LoadingScreen, Screen } from '@/components/screen';
import { LanguageButton, TopBar } from '@/components/top-bar';
import { useLanguage } from '@/i18n';
import { pt } from '@/i18n/pt';
import { changePassword, useEmailLink } from '@/lib/auth';
import { useSession } from '@/lib/session';
import { useAction } from '@/lib/use-action';
import { MIN_PASSWORD_LENGTH } from '@/lib/validation';
import { text } from '@/theme';

export function generateMetadata(): Metadata {
  return { title: pt.auth.newPassword };
}

/** Aquí llega el enlace para recuperar la contraseña: abre la sesión y deja elegir una nueva. */
export default function NewPasswordScreen() {
  const { t } = useLanguage();
  const { session } = useSession();
  const link = useEmailLink();
  const { busy, problem, setProblem, run } = useAction();
  const [password, setPassword] = useState('');

  if (link.opening) return <LoadingScreen label={t('auth.openingLink')} />;
  if (session.status === 'loading') return <LoadingScreen />;

  const submit = async () => {
    if (password.length < MIN_PASSWORD_LENGTH) return setProblem('shortPassword');
    if (await run(() => changePassword(password))) router.replace('/');
  };
  const shownProblem = problem ?? link.problem;

  return (
    <Screen narrow title={t('auth.newPassword')}>
      <TopBar>
        <LanguageButton />
      </TopBar>
      <Panel>
        <Text role="heading" aria-level={1} style={text.title}>
          {t('auth.newPassword')}
        </Text>
        <ProblemText>{shownProblem && t(`problems.${shownProblem}`)}</ProblemText>
        {session.status === 'signedOut' ? (
          <>
            <Text style={text.body}>{t('auth.newPasswordText')}</Text>
            <Button label={t('auth.recoverSend')} href="/recuperar-senha" />
          </>
        ) : (
          <>
            <PasswordField isNew value={password} onChangeText={setPassword} onSubmitEditing={submit} />
            <Button label={t('auth.savePassword')} busy={busy} onPress={submit} />
          </>
        )}
      </Panel>
    </Screen>
  );
}
