import { Text } from 'react-native';

import { JobCard } from '@/components/job/card';
import { SkillReasons } from '@/components/job/fit';
import { useLanguage } from '@/i18n';
import { toJob } from '@/lib/job-draft';
import { text } from '@/theme';

import type { StepProps } from './types';
import { HomeWorkWarning, PayWarnings } from './warnings';

export function Review({ draft }: StepProps) {
  const { t } = useLanguage();
  const job = toJob(draft);
  return (
    <>
      <JobCard job={job}>
        <SkillReasons asked={job.job_skills} />
      </JobCard>
      <PayWarnings job={job} />
      <HomeWorkWarning job={job} />
      <Text style={text.body}>{t('publish.note')}</Text>
    </>
  );
}
