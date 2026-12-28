import Users from 'lucide-react-native/icons/users';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/button';
import { Panel, ProblemText } from '@/components/form';
import { LinkRow } from '@/components/link-row';
import { Notice, QueryView } from '@/components/query-view';
import { Screen } from '@/components/screen';
import { BackButton, LanguageButton, TopBar } from '@/components/top-bar';
import { useLanguage } from '@/i18n';
import { endOf, isOpen, useApplicants, useCloseJob, useOwnJob, type OwnJob } from '@/lib/jobs';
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
          people.map(({ worker_id: id, km, score, worker_profiles: { profiles: person, worker_skills: skills } }) => (
            <LinkRow key={id} href={{ pathname: '/profissional', params: { id } }}>
              <View style={styles.skills}>
                <SkillReasons
                  asked={job.job_skills}
                  known={Object.fromEntries(skills.map(({ skill_id, level }) => [skill_id, level]))}
                  whose="theirs"
                />
              </View>
              <Text style={text.body}>{person?.full_name}</Text>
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

/** Pregunta antes de encerrar, porque no se puede deshacer. */
function CloseQuestion({ id, onDone }: { id: string; onDone: () => void }) {
  const { t } = useLanguage();
  const { mutate, isPending, isError } = useCloseJob();
  return (
    <Panel>
      <Text role="alert" style={text.body}>
        {t('ownJobs.closeQuestion')}
      </Text>
      <ProblemText>{isError ? t('common.saveFailed') : null}</ProblemText>
      <Button
        label={t('ownJobs.closeConfirm')}
        busy={isPending}
        onPress={() => mutate(id, { onSuccess: onDone })}
      />
      <Button kind="plain" label={t('common.cancel')} onPress={onDone} />
    </Panel>
  );
}

function OwnJobDetails({ job, onClose }: { job: OwnJob; onClose: () => void }) {
  const { t } = useLanguage();
  const open = isOpen(job);
  return (
    <>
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
  const [closing, setClosing] = useState(false);
  return (
    <Screen
      narrow
      title={t('job.title')}
      footer={closing && <CloseQuestion id={id} onDone={() => setClosing(false)} />}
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
