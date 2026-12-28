import type { Metadata } from 'expo-router/server';
import { useState } from 'react';
import { Text } from 'react-native';

import { Button } from '@/components/button';
import { EmailField, Panel, ProblemText } from '@/components/form';
import { Screen } from '@/components/screen';
import { BackButton, LanguageButton, TopBar } from '@/components/top-bar';
import { useLanguage } from '@/i18n';
import { pt } from '@/i18n/pt';
import { sendRecovery } from '@/lib/auth';
import { useAction } from '@/lib/use-action';
import { isEmail } from '@/lib/validation';
import { text } from '@/theme';

export function generateMetadata(): Metadata {
  return { title: pt.auth.recover };
}

export default function RecoverPasswordScreen() {
  const { t } = useLanguage();
  const { busy, problem, setProblem, run } = useAction();
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);

  const address = email.trim();
  const submit = async () => {
    if (!isEmail(address)) return setProblem('invalidEmail');
    setSent(await run(() => sendRecovery(address)));
  };

  return (
    <Screen narrow title={t('auth.recover')}>
      <TopBar>
        <BackButton />
        <LanguageButton />
      </TopBar>
      <Panel>
        <Text role="heading" aria-level={1} style={text.title}>
          {t('auth.recover')}
        </Text>
        {sent ? (
          <Text role="status" style={text.body}>
            {t('auth.recoverSent', { email: address })}
          </Text>
        ) : (
          <>
            <Text style={text.body}>{t('auth.recoverText')}</Text>
            <ProblemText>{problem && t(`problems.${problem}`)}</ProblemText>
            <EmailField value={email} onChangeText={setEmail} onSubmitEditing={submit} />
            <Button label={t('auth.recoverSend')} busy={busy} onPress={submit} />
          </>
        )}
      </Panel>
    </Screen>
  );
}
