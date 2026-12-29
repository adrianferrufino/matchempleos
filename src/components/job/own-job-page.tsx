import Users from 'lucide-react-native/icons/users';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/button';
import { DealLink } from '@/components/deal/link';
import { useDealTexts } from '@/components/deal/texts';
import { LinkRow } from '@/components/link-row';
import { Notice, QueryView } from '@/components/query-view';
import { Question } from '@/components/question';
import { ReputationLine } from '@/components/reputation';
import { Screen } from '@/components/screen';
import { BackButton, LanguageButton, TopBar } from '@/components/top-bar';
import { useLanguage } from '@/i18n';
import { dealOf, endOf, isOpen, useApplicants, useCloseJob, useOwnJob, type OwnJob } from '@/lib/jobs';
import { spacing, text } from '@/theme';

import { Cell, JobCard } from './card';
import { SkillReasons } from './fit';

/** Quiénes marcaron interés, con sus habilidades antes que su nombre. */
function Applicants({ job }: { job: OwnJob }) {
  const { t } = useLanguage();
  const applicants = useApplicants(job.id);
  return (
    <QueryView query={applicants}>
      {(people) =>
        people.length ? (
          people.map(({ worker_id: id, km, score, reputation, worker_profiles: { profiles: person, worker_skills: skills } }) => (
            <LinkRow key={id} href={{ pathname: '/profissional', params: { id, trabalho: job.id } }}>
              <View style={styles.skills}>
                <SkillReasons
                  asked={job.job_skills}
                  known={Object.fromEntries(skills.map(({ skill_id, level }) => [skill_id, level]))}
                  whose="theirs"
                />
              </View>
              <Text style={text.body}>{person?.full_name}</Text>
              <ReputationLine value={reputation} />
              <Text style={text.small}>
                {t('fit.score', { score })} · {km ? t('ownJobs.nearby', { km }) : t('ownJobs.sameZone')}
              </Text>
            </LinkRow>
          ))
        ) : (
          <Notice>{t('ownJobs.waiting')}</Notice>
        )
      }
    </QueryView>
  );
}

function OwnJobDetails({ job, onClose }: { job: OwnJob; onClose: () => void }) {
  const { t } = useLanguage();
  const open = isOpen(job);
  const deal = dealOf(job);
  return (
    <>
      {deal && <DealLink deal={deal} />}
      <JobCard
        job={job}
        headingLevel={1}
        by={open ? null : t(endOf(job))}
        cell={<Cell icon={Users} title={t('ownJobs.interested', { count: job.matches[0].count })} />}
      >
        <SkillReasons asked={job.job_skills} />
      </JobCard>
      {open && (
        <>
          <Notice>{t('ownJobs.notified', { count: job.notified_count })}</Notice>
          {job.notified_count > 0 && <Applicants job={job} />}
          <Button kind="plain" label={t('ownJobs.close')} onPress={onClose} />
        </>
      )}
      <Button
        kind="plain"
        label={t('ownJobs.similar')}
        href={{ pathname: '/publicar/[step]', params: { step: 'servicos', parecido: job.id } }}
      />
    </>
  );
}

export function OwnJobPage({ id }: { id: string }) {
  const { t } = useLanguage();
  const job = useOwnJob(id);
  const close = useCloseJob();
  const [closing, setClosing] = useState(false);
  const deal = job.data && dealOf(job.data);
  const dealTexts = useDealTexts();
  return (
    <Screen
      narrow
      title={t('job.title')}
      footer={
        closing && (
          <Question confirmLabel={t('ownJobs.closeConfirm')} mutation={close} id={id} onDone={() => setClosing(false)}>
            {[t('ownJobs.closeQuestion'), deal && t('ownJobs.closeDeal', { name: dealTexts.nameOf(deal) })].filter(Boolean).join(' ')}
          </Question>
        )
      }
    >
      <TopBar>
        <BackButton />
        <LanguageButton />
      </TopBar>
      <QueryView query={job}>
        {(data) =>
          data ? <OwnJobDetails job={data} onClose={() => setClosing(true)} /> : <Notice>{t('job.gone')}</Notice>
        }
      </QueryView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  skills: { gap: spacing.s, marginBottom: spacing.xs },
});
