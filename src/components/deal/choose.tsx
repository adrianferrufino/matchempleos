import { router } from 'expo-router';
import { Text } from 'react-native';

import { Button } from '@/components/button';
import { SaveProblem } from '@/components/form';
import { useLanguage } from '@/i18n';
import { useChoose } from '@/lib/deals';
import { dealOf, isOpen, type OwnJob } from '@/lib/jobs';
import { text } from '@/theme';

import { useDealTexts } from './texts';

type ChooseWorkerProps = { job: OwnJob; workerId: string; name: string };

/** Elige a un interesado o, si ya hay una negociación por ese trabajo, la abre. */
export function ChooseWorker({ job, workerId, name }: ChooseWorkerProps) {
  const { t } = useLanguage();
  const texts = useDealTexts();
  const { mutate, isPending, error } = useChoose();
  const deal = dealOf(job);
  const openDeal = (id: string) => router.push({ pathname: '/negociacao', params: { id } });

  if (deal) {
    const isTheirs = deal.worker_id === workerId;
    return (
      <>
        {!isTheirs && <Text style={text.small}>{t('choice.busy', { name: texts.nameOf(deal) })}</Text>}
        <Button kind={isTheirs ? 'main' : 'plain'} label={t('deals.open')} onPress={() => openDeal(deal.id)} />
      </>
    );
  }
  if (!isOpen(job)) return null;
  return (
    <>
      <SaveProblem error={error} gone="choice.gone" />
      <Text style={text.small}>{t('choice.text', { name })}</Text>
      <Button
        label={t('choice.choose')}
        busy={isPending}
        onPress={() => mutate({ jobId: job.id, workerId }, { onSuccess: openDeal })}
      />
    </>
  );
}
