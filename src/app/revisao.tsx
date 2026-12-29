import { router, useLocalSearchParams } from 'expo-router';
import type { Metadata } from 'expo-router/server';
import { useState } from 'react';
import { Text } from 'react-native';

import { Field } from '@/components/form';
import { FormScreen } from '@/components/form-screen';
import { LoadingScreen } from '@/components/screen';
import { useLanguage } from '@/i18n';
import { pt } from '@/i18n/pt';
import { MAX_REVIEW_NOTE, useAskReview } from '@/lib/jobs';
import { useSession } from '@/lib/session';
import { text } from '@/theme';

export function generateMetadata(): Metadata {
  return { title: pt.review.ask };
}

/** El profesional explica por qué cree que combina con un trabajo, aunque la app diga que no. */
export default function ReviewScreen() {
  const { t } = useLanguage();
  const { id = '' } = useLocalSearchParams<{ id: string }>();
  const { session } = useSession();
  const { mutateAsync } = useAskReview(id);
  const [note, setNote] = useState('');
  const [tried, setTried] = useState(false);
  if (session.status !== 'ready') return <LoadingScreen />;

  const missing = !note.trim();
  const send = async () => {
    await mutateAsync(note);
    router.dismissTo({ pathname: '/trabalho', params: { id } });
  };
  const submit = () => {
    setTried(true);
    if (!missing) return send();
  };

  return (
    <FormScreen
      title={t('review.ask')}
      submitLabel={t('review.send')}
      problem={tried && missing ? t('review.noteMissing') : null}
      gone="job.gone"
      onSubmit={submit}
    >
      <Text style={text.body}>{t('review.text')}</Text>
      <Field
        label={t('review.note')}
        hint={t('review.noteHint')}
        value={note}
        onChangeText={setNote}
        multiline
        maxLength={MAX_REVIEW_NOTE}
      />
    </FormScreen>
  );
}
