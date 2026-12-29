import User from 'lucide-react-native/icons/user';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/button';
import { Panel, ProblemText, SaveProblem } from '@/components/form';
import { JobCard } from '@/components/job/card';
import { Reason, SkillReasons } from '@/components/job/fit';
import { useJobTexts } from '@/components/job/texts';
import { LinkRow } from '@/components/link-row';
import { HomeWorkWarning, PayWarnings } from '@/components/publish/warnings';
import { Question } from '@/components/question';
import { Screen } from '@/components/screen';
import { BackButton, LanguageButton, TopBar } from '@/components/top-bar';
import { useLanguage } from '@/i18n';
import {
  checkContact,
  deadlineOf,
  stateOf,
  termsOf,
  useAccept,
  useCancelDeal,
  useEndDeal,
  useFinishJob,
  type Contact,
  type Deal,
} from '@/lib/deals';
import type { Job } from '@/lib/jobs';
import { startOf } from '@/lib/schedule';
import { useAccount } from '@/lib/session';
import { spacing, text } from '@/theme';

import { AgreedContact, ContactFields } from './contact';
import { NextSteps } from './next-steps';
import { useDealTexts } from './texts';

/** Qué cambió respecto de lo publicado. */
function Changes({ published, terms }: { published: Job; terms: Job }) {
  const { t } = useLanguage();
  const texts = useJobTexts();
  const parts = [
    { title: 'terms.changedDays', write: (job: Job) => `${texts.dates(job)} (${texts.days(job)})` },
    { title: 'terms.changedHours', write: texts.hours },
    { title: 'terms.changedPay', write: texts.pay },
  ] as const;
  return parts
    .filter(({ write }) => write(terms) !== write(published))
    .map(({ title, write }) => (
      <Reason key={title} state="changed" title={t(title)} detail={t('terms.published', { value: write(published) })} />
    ));
}

type Ending = 'end' | 'cancel' | 'finish';

/** Pregunta antes de terminar una negociación, de cancelar un acuerdo o de dar el trabajo por hecho. */
function EndingQuestion({ ending, deal, onDone }: { ending: Ending; deal: Deal; onDone: () => void }) {
  const { t } = useLanguage();
  const { role } = useAccount().profile;
  const mutations = { end: useEndDeal(), cancel: useCancelDeal(), finish: useFinishJob() };
  const texts = {
    end: { question: role === 'worker' ? 'terms.endWorker' : 'terms.endEmployer', confirm: 'ownJobs.closeConfirm' },
    cancel: { question: 'terms.cancelQuestion', confirm: 'terms.cancelConfirm' },
    finish: { question: 'terms.finishQuestion', confirm: 'terms.finishConfirm' },
  } as const;
  const { question, confirm } = texts[ending];
  return (
    <Question confirmLabel={t(confirm)} mutation={mutations[ending]} id={deal.id} onDone={onDone}>
      {t(question, { name: useDealTexts().nameOf(deal) })}
    </Question>
  );
}

/** Las condiciones que valen ahora, y lo que cada uno puede hacer con ellas. */
export function Terms({ deal, contact: saved }: { deal: Deal; contact: Contact }) {
  const { t } = useLanguage();
  const texts = useDealTexts();
  const { userId, profile } = useAccount();
  const { role } = profile;
  const { jobs: published, proposals: proposal } = deal;
  const name = texts.nameOf(deal);
  const terms = termsOf(published, proposal);
  const state = stateOf(deal, userId);

  const [contact, setContact] = useState(saved);
  const [tried, setTried] = useState(false);
  const [readId, setReadId] = useState(proposal?.id);
  const [ending, setEnding] = useState<Ending | null>(null);
  const accept = useAccept();

  const problems = checkContact(contact, role);
  const [firstProblem] = Object.values(problems);
  const isPast = startOf(terms) <= new Date();
  const canAccept = state === 'theirs' && !isPast;
  const explanation =
    state === 'cancelled'
      ? (`terms.cancelled${deal.cancelled_by === userId ? 'Mine' : 'Theirs'}` as const)
      : (`terms.${state}` as const);
  const submit = (proposalId: string) => {
    setTried(true);
    if (!firstProblem) accept.mutate({ proposalId, contact });
  };

  const proposalForm = { pathname: '/proposta', params: { id: deal.id } } as const;
  const actions = {
    new: <Button label={t('terms.propose')} href={proposalForm} />,
    mine: <Button kind="plain" label={t('terms.changeMine')} href={proposalForm} />,
    theirs: (
      <>
        {/* Nadie acepta algo que cambió mientras lo leía. */}
        {canAccept && proposal && proposal.id !== readId && (
          <>
            <ProblemText>{t('terms.justChanged')}</ProblemText>
            <Button label={t('terms.checked')} onPress={() => setReadId(proposal.id)} />
          </>
        )}
        {canAccept && proposal && proposal.id === readId && (
          <>
            <ProblemText>{tried && firstProblem ? t(firstProblem) : null}</ProblemText>
            <SaveProblem error={accept.error} gone="terms.gone" />
            <Button label={t('terms.accept')} busy={accept.isPending} onPress={() => submit(proposal.id)} />
          </>
        )}
        {isPast && <ProblemText>{t('terms.past')}</ProblemText>}
        <Button kind="plain" label={t('terms.proposeOthers')} href={proposalForm} />
      </>
    ),
    agreed: null,
    finished: <NextSteps deal={deal} />,
    cancelled: <NextSteps deal={deal} />,
    ended: <NextSteps deal={deal} />,
  }[state];

  return (
    <Screen
      narrow
      title={t('terms.title')}
      footer={
        ending ? (
          <EndingQuestion ending={ending} deal={deal} onDone={() => setEnding(null)} />
        ) : (
          actions && <View style={styles.actions}>{actions}</View>
        )
      }
    >
      <TopBar>
        <BackButton />
        <LanguageButton />
      </TopBar>
      <Panel>
        <Text role="heading" aria-level={1} style={text.title}>
          {t(deal.finishes_at ? `deals.${state}` : 'terms.title')}
        </Text>
        <Text role="status" style={text.body}>
          {[t(explanation, { name }), texts.deadline(deal), texts.rating(deal)].filter(Boolean).join(' ')}
        </Text>
      </Panel>
      {deal.status === 'agreed' && <AgreedContact deal={deal} />}
      <JobCard job={terms} by={name}>
        <Changes published={published} terms={terms} />
        <SkillReasons asked={terms.job_skills} />
      </JobCard>
      {deal.status === 'open' && (
        <>
          <PayWarnings job={terms} />
          <HomeWorkWarning job={terms} />
        </>
      )}
      {canAccept && (
        <Panel>
          <ContactFields value={contact} onChange={setContact} problems={tried ? problems : {}} name={name} />
        </Panel>
      )}
      {role === 'employer' && deal.status !== 'ended' && (
        <LinkRow
          href={{ pathname: '/profissional', params: { id: deal.worker_id, trabalho: deal.job_id } }}
          icon={User}
        >
          <Text style={text.heading}>{t('terms.profile', { name })}</Text>
        </LinkRow>
      )}
      {deal.status === 'open' && !(role === 'employer' && deadlineOf(deal)) && (
        <Button kind="plain" label={t('terms.end')} onPress={() => setEnding('end')} />
      )}
      {state === 'agreed' && (
        <Button
          kind="plain"
          label={t(isPast ? 'terms.finish' : 'terms.cancel')}
          onPress={() => setEnding(isPast ? 'finish' : 'cancel')}
        />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  actions: { gap: spacing.s },
});
