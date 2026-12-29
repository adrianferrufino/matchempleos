import { router, useLocalSearchParams } from 'expo-router';
import type { Metadata } from 'expo-router/server';
import { useState } from 'react';
import { Text } from 'react-native';

import { DealLoader } from '@/components/deal/loader';
import { useDealTexts } from '@/components/deal/texts';
import { Field } from '@/components/form';
import { FormScreen } from '@/components/form-screen';
import { LoadingScreen } from '@/components/screen';
import { StarPicker } from '@/components/stars';
import { useLanguage } from '@/i18n';
import { pt } from '@/i18n/pt';
import type { Deal } from '@/lib/deals';
import { MAX_COMMENT, useRate, type Stars } from '@/lib/ratings';
import { useSession } from '@/lib/session';
import { text } from '@/theme';

export function generateMetadata(): Metadata {
  return { title: pt.rating.give };
}

function RatingForm({ deal }: { deal: Deal }) {
  const { t } = useLanguage();
  const texts = useDealTexts();
  const { mutateAsync } = useRate();
  const [id] = useState(() => crypto.randomUUID()); // Si se reintenta, el servidor sabe que es la misma.
  const [stars, setStars] = useState<Stars | null>(null);
  const [comment, setComment] = useState('');
  const [tried, setTried] = useState(false);

  const send = async (chosen: Stars) => {
    await mutateAsync({ id, dealId: deal.id, stars: chosen, comment });
    router.dismissTo({ pathname: '/negociacao', params: { id: deal.id } });
  };
  const submit = () => {
    setTried(true);
    if (stars) return send(stars);
  };

  return (
    <FormScreen
      title={t('rating.question', { name: texts.nameOf(deal) })}
      submitLabel={t('rating.send')}
      problem={tried && !stars ? t('rating.starsMissing') : null}
      gone="rating.gone"
      onSubmit={submit}
    >
      <Text style={text.body}>{texts.rating(deal) ?? t('rating.gone')}</Text>
      <StarPicker value={stars} onChange={setStars} />
      <Field
        label={t('rating.comment')}
        hint={t('rating.commentHint')}
        value={comment}
        onChangeText={setComment}
        multiline
        maxLength={MAX_COMMENT}
      />
    </FormScreen>
  );
}

/** Califica a la otra persona de un acuerdo que terminó o que ella canceló. */
export default function RateScreen() {
  const { t } = useLanguage();
  const { id = '' } = useLocalSearchParams<{ id: string }>();
  const { session } = useSession();
  if (session.status !== 'ready') return <LoadingScreen />;
  return (
    <DealLoader id={id} title={t('rating.give')}>
      {(deal) => <RatingForm deal={deal} />}
    </DealLoader>
  );
}
