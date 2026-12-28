import type { Metadata } from 'expo-router/server';
import { useState } from 'react';
import { Text } from 'react-native';

import { Button } from '@/components/button';
import { EmailField, Panel, PasswordField, ProblemText } from '@/components/form';
import { Screen } from '@/components/screen';
import { BackButton, LanguageButton, TopBar } from '@/components/top-bar';
import { useLanguage } from '@/i18n';
import { pt } from '@/i18n/pt';
import { resendConfirmation, signIn, signUp } from '@/lib/auth';
import { useAction } from '@/lib/use-action';
import { isEmail, MIN_PASSWORD_LENGTH } from '@/lib/validation';
import { text } from '@/theme';

export function generateMetadata(): Metadata {
  return { title: pt.auth.signUp };
}

export default function SignUpScreen() {
  const { t } = useLanguage();
  const { busy, problem, setProblem, run } = useAction();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [sent, setSent] = useState(false);
  const [resent, setResent] = useState(false);

  const address = email.trim();
  const submit = async () => {
    if (!isEmail(address)) return setProblem('invalidEmail');
    if (password.length < MIN_PASSWORD_LENGTH) return setProblem('shortPassword');
    setSent(await run(() => signUp(address, password)));
  };

  return (
    <Screen narrow title={t('auth.signUp')}>
      <TopBar>
        <BackButton />
        <LanguageButton />
      </TopBar>
      {sent ? (
        <Panel>
          <Text role="heading" aria-level={1} style={text.title}>
            {t('auth.checkEmail')}
          </Text>
          <Text style={text.body}>{t('auth.checkEmailText', { email: address })}</Text>
          <Text style={text.small}>{t('auth.checkEmailHint')}</Text>
          <ProblemText>{problem && t(`problems.${problem}`)}</ProblemText>
          {resent && (
            <Text role="status" style={text.body}>
              {t('auth.resent')}
            </Text>
          )}
          <Button
            label={t('auth.confirmed')}
            busy={busy}
            onPress={() => {
              setResent(false);
              run(() => signIn(address, password));
            }}
          />
          <Button
            kind="plain"
            label={t('auth.resend')}
            busy={busy}
            onPress={async () => setResent(await run(() => resendConfirmation(address)))}
          />
        </Panel>
      ) : (
        <Panel>
          <Text role="heading" aria-level={1} style={text.title}>
            {t('auth.signUp')}
          </Text>
          <ProblemText>{problem && t(`problems.${problem}`)}</ProblemText>
          <EmailField value={email} onChangeText={setEmail} />
          <PasswordField isNew value={password} onChangeText={setPassword} onSubmitEditing={submit} />
          <Button label={t('auth.signUp')} busy={busy} onPress={submit} />
          <Button kind="plain" label={t('auth.haveAccount')} href="/entrar" />
        </Panel>
      )}
    </Screen>
  );
}
