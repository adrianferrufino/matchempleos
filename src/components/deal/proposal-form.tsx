import { router } from 'expo-router';
import { useState } from 'react';
import { Text } from 'react-native';

import { FormScreen } from '@/components/form-screen';
import { Pay } from '@/components/publish/payment';
import { HomeWorkWarning } from '@/components/publish/warnings';
import { Dates } from '@/components/publish/when';
import { useLanguage } from '@/i18n';
import { checkContact, termsOf, usePropose, type Contact, type Deal } from '@/lib/deals';
import { checkStep, newProposal, toJob, type JobDraft } from '@/lib/job-draft';
import { payLimits } from '@/lib/pay';
import { useAccount } from '@/lib/session';
import { text } from '@/theme';

import { ContactFields } from './contact';

/** Propone fechas, horario y pago. Empieza con las condiciones que valen ahora. */
export function ProposalForm({ deal, contact: saved }: { deal: Deal; contact: Contact }) {
  const { t } = useLanguage();
  const { role } = useAccount().profile;
  const [draft, setDraft] = useState(() => newProposal(termsOf(deal.jobs, deal.proposals)));
  const [contact, setContact] = useState(saved);
  const [tried, setTried] = useState(false);
  const { mutateAsync } = usePropose(deal.id);

  const problems = { ...checkStep('quando', draft), ...checkStep('pagamento', draft) };
  const contactProblems = checkContact(contact, role);
  const [firstProblem] = Object.values({ ...problems, ...contactProblems });

  // Al cambiar algo es otra propuesta. Si solo se reintenta, lleva el mismo `id` y el servidor no la repite.
  const change = (changes: Partial<JobDraft>) => setDraft({ ...draft, ...changes, id: crypto.randomUUID() });

  const send = async () => {
    try {
      await mutateAsync({ job: toJob(draft), contact });
    } catch {
      return false;
    }
    router.dismissTo({ pathname: '/negociacao', params: { id: deal.id } });
    return true;
  };
  const submit = () => {
    setTried(true);
    if (!firstProblem) return send();
  };

  return (
    <FormScreen
      title={t('terms.propose')}
      submitLabel={t('terms.send')}
      problem={tried && firstProblem ? t(firstProblem, payLimits) : null}
      failedText={t('terms.sendFailed')}
      onSubmit={submit}
    >
      <Text style={text.body}>{t('terms.hint')}</Text>
      <Dates draft={draft} onChange={change} problems={tried ? problems : {}} />
      <Pay draft={draft} onChange={change} problems={tried ? problems : {}} />
      <HomeWorkWarning job={toJob(draft)} />
      <ContactFields value={contact} onChange={setContact} problems={tried ? contactProblems : {}} name={deal.other_name} />
    </FormScreen>
  );
}
