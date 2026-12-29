import Constants from 'expo-constants';
import type { Metadata } from 'expo-router/server';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/button';
import { Panel } from '@/components/form';
import { Loading } from '@/components/query-view';
import { Question } from '@/components/question';
import { Screen } from '@/components/screen';
import { SignInForm } from '@/components/sign-in-form';
import { SupportRow } from '@/components/support';
import { BackButton, LanguageButton, TopBar } from '@/components/top-bar';
import { useLanguage } from '@/i18n';
import { pt } from '@/i18n/pt';
import { useDeleteAccount } from '@/lib/account';
import { useSession } from '@/lib/session';
import { spacing, text } from '@/theme';

export function generateMetadata(): Metadata {
  return { title: pt.deletion.title };
}

const parts = [
  { title: 'deletion.erased', body: 'deletion.erasedText' },
  { title: 'deletion.ends', body: 'deletion.endsText' },
  { title: 'deletion.kept', body: 'deletion.keptText' },
] as const;

/** Qué cuenta se va a borrar o, si no se sabe, cómo entrar a ella. */
function Account({ onAsk }: { onAsk: (email: string) => void }) {
  const { t } = useLanguage();
  const { session, retry } = useSession();
  switch (session.status) {
    case 'loading':
      return <Loading />;
    case 'failed':
      return (
        <Panel>
          <Text role="alert" style={text.body}>
            {t('offline.text')}
          </Text>
          <Button label={t('common.tryAgain')} onPress={retry} />
        </Panel>
      );
    case 'signedOut':
      return (
        <Panel>
          <Text role="heading" aria-level={2} style={text.heading}>
            {t('deletion.signIn')}
          </Text>
          <SignInForm />
        </Panel>
      );
    default:
      return (
        <Panel>
          <Text style={text.body}>{t('account.email', { email: session.email })}</Text>
          <Button label={t('deletion.submit')} onPress={() => onAsk(session.email)} />
        </Panel>
      );
  }
}

/** Funciona también sin haber entrado: Google Play pide una página web para borrar la cuenta sin instalar la app. */
export default function DeleteAccountScreen() {
  const { t } = useLanguage();
  const deletion = useDeleteAccount();
  const [asked, setAsked] = useState<string | null>(null); // El correo de la cuenta que quiere borrar.
  const isDone = deletion.isSuccess;
  return (
    <Screen
      narrow
      title={t('deletion.title')}
      footer={
        asked !== null && (
          <Question
            confirmLabel={t('deletion.confirm')}
            mutation={deletion}
            id={undefined}
            failed="deletion.failed"
            onDone={() => setAsked(null)}
          >
            {t('deletion.question', { email: asked })}
          </Question>
        )
      }
    >
      <TopBar>
        <BackButton />
        <LanguageButton />
      </TopBar>
      <Panel>
        <Text role="heading" aria-level={1} style={text.title}>
          {t(isDone ? 'deletion.done' : 'deletion.title')}
        </Text>
        <Text style={text.body}>
          {isDone ? t('deletion.doneText') : t('deletion.text', { app: Constants.expoConfig?.name ?? '' })}
        </Text>
        {isDone ? (
          <Button label={t('deletion.home')} href="/" />
        ) : (
          parts.map(({ title, body }) => (
            <View key={title} style={styles.part}>
              <Text role="heading" aria-level={2} style={text.heading}>
                {t(title)}
              </Text>
              <Text style={text.body}>{t(body)}</Text>
            </View>
          ))
        )}
      </Panel>
      {!isDone && !deletion.isPending && <Account onAsk={setAsked} />}
      <SupportRow />
    </Screen>
  );
}

const styles = StyleSheet.create({
  part: { gap: spacing.xs, marginTop: spacing.s },
});
