import { router } from 'expo-router';
import { Text } from 'react-native';

import { Button } from '@/components/button';
import { SaveProblem } from '@/components/form';
import { useLanguage } from '@/i18n';
import { useChoose, type Deal } from '@/lib/deals';
import { activeDeal, isOpen, type OwnJob } from '@/lib/jobs';
import { useAccount } from '@/lib/session';
import { text } from '@/theme';

type ChooseWorkerProps = { job: OwnJob; workerId: string; name: string };

/** Elige a un interesado o, si ya hay una negociación por ese trabajo, la abre. */
export function ChooseWorker({ job, workerId, name }: ChooseWorkerProps) {
  const { t } = useLanguage();
  const { mutate, isPending, error } = useChoose();
  const deal = activeDeal(job);
  const openDeal = (id: string) => router.push({ pathname: '/negociacao', params: { id } });

  if (deal) {
    const isTheirs = deal.worker_id === workerId;
    return (
      <>
        {!isTheirs && <Text style={text.small}>{t('choice.busy', { name: deal.other_name })}</Text>}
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

/** Si una negociación termina sin acuerdo, quien contrata vuelve a los interesados. */
export function ChooseAnother({ deal }: { deal: Deal }) {
  const { t } = useLanguage();
  const { role } = useAccount().profile;
  if (role === 'worker' || !isOpen(deal.jobs)) return null;
  return <Button label={t('choice.another')} href={{ pathname: '/trabalho', params: { id: deal.job_id } }} />;
}
