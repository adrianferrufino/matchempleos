import type { Metadata } from 'expo-router/server';
import { useState } from 'react';
import { Text } from 'react-native';

import { Button } from '@/components/button';
import { EmailField, Panel, PasswordField, ProblemText } from '@/components/form';
import { LoadingScreen, Screen } from '@/components/screen';
import { BackButton, LanguageButton, TopBar } from '@/components/top-bar';
import { useLanguage } from '@/i18n';
import { pt } from '@/i18n/pt';
import { resendConfirmation, signIn, useEmailLink } from '@/lib/auth';
import { useAction } from '@/lib/use-action';
import { isEmail } from '@/lib/validation';
import { text } from '@/theme';

export function generateMetadata(): Metadata {
  return { title: pt.auth.signIn };
}

/** También llega aquí el enlace que confirma el correo. */
export default function SignInScreen() {
  const { t } = useLanguage();
  const link = useEmailLink();
  const { busy, problem, setProblem, run } = useAction();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [resent, setResent] = useState(false);

  if (link.opening) return <LoadingScreen label={t('auth.openingLink')} />;

  const address = email.trim();
  const submit = () => {
    setResent(false);
    if (isEmail(address)) run(() => signIn(address, password));
    else setProblem('invalidEmail');
  };
  const shownProblem = problem ?? link.problem;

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
        {shownProblem === 'otherDevice' ? (
          // El servidor ya confirmó el correo; lo único que no viaja a otro dispositivo es la sesión.
          <Text role="status" style={text.body}>
            {t('auth.confirmedElsewhere')}
          </Text>
        ) : (
          <ProblemText>{shownProblem && t(`problems.${shownProblem}`)}</ProblemText>
        )}
        {problem === 'notConfirmed' && (
          <Button
            kind="plain"
            label={t('auth.resend')}
            busy={busy}
            onPress={async () => setResent(await run(() => resendConfirmation(address)))}
          />
        )}
        {resent && (
          <Text role="status" style={text.body}>
            {t('auth.resent')}
          </Text>
        )}
        <EmailField value={email} onChangeText={setEmail} />
        <PasswordField value={password} onChangeText={setPassword} onSubmitEditing={submit} />
        <Button label={t('auth.signIn')} busy={busy} onPress={submit} />
        <Button kind="plain" label={t('auth.forgot')} href="/recuperar-senha" />
        <Button kind="plain" label={t('auth.noAccount')} href="/criar-conta" />
      </Panel>
    </Screen>
  );
}
