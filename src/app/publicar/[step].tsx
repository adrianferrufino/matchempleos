import { Redirect, router, useLocalSearchParams } from 'expo-router';
import type { Metadata } from 'expo-router/server';
import { useState, type ReactNode } from 'react';

import { FormScreen } from '@/components/form-screen';
import { Payment } from '@/components/publish/payment';
import { Review } from '@/components/publish/review';
import { Services } from '@/components/publish/services';
import type { StepProps } from '@/components/publish/types';
import { When } from '@/components/publish/when';
import { useLanguage } from '@/i18n';
import { pt } from '@/i18n/pt';
import { checkStep, steps, toJob, useJobDraft, type Step } from '@/lib/job-draft';
import { usePublish } from '@/lib/jobs';

export function generateStaticParams() {
  return steps.map((step) => ({ step }));
}

export function generateMetadata(): Metadata {
  return { title: pt.ownJobs.publish };
}

const fields: Record<Step, (props: StepProps) => ReactNode> = {
  servicos: Services,
  quando: When,
  pagamento: Payment,
  revisao: Review,
};

export default function PublishStepScreen() {
  const { t } = useLanguage();
  const { step } = useLocalSearchParams<{ step: Step }>();
  const { draft, change } = useJobDraft();
  const publish = usePublish();
  const [tried, setTried] = useState(false);

  const index = steps.indexOf(step);
  const isIncomplete = (other: Step) => Object.keys(checkStep(other, draft)).length > 0;
  // Al recargar la página se pierde lo escrito, así que se vuelve al primer paso que falta.
  const pending = index < 0 ? steps[0] : steps.slice(0, index).find(isIncomplete);
  if (pending) return <Redirect href={`/publicar/${pending}`} />;

  const next = steps[index + 1];
  const Fields = fields[step];
  const finish = async () => {
    try {
      await publish.mutateAsync(toJob(draft));
    } catch {
      return false;
    }
    router.dismissTo('/trabalhos');
    router.push({ pathname: '/trabalho', params: { id: draft.id } });
    return true;
  };
  const submit = () => {
    setTried(true);
    if (isIncomplete(step)) return;
    if (!next) return finish();
    router.push(`/publicar/${next}`);
  };

  return (
    <FormScreen
      title={t(`steps.${step}`)}
      progress={t('common.step', { current: index + 1, total: steps.length })}
      submitLabel={t(next ? 'common.continue' : 'publish.submit')}
      failedText={t('publish.failed')}
      onSubmit={submit}
    >
      <Fields draft={draft} onChange={change} problems={tried ? checkStep(step, draft) : {}} />
    </FormScreen>
  );
}
