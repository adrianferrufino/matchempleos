import type { DraftProblems, JobDraft } from '@/lib/job-draft';

export type StepProps = {
  draft: JobDraft;
  onChange: (changes: Partial<JobDraft>) => void;
  problems: DraftProblems;
};
