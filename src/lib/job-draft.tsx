import { createContext, use, useState, type PropsWithChildren } from 'react';

import type { TranslationKey } from '@/i18n';

import type { AskedSkill, Job } from './jobs';
import { MAX_PAY_CENTS, MIN_PAY_CENTS } from './pay';
import type { Level } from './profile';
import { parseTime, startOf, workDays } from './schedule';

/** Pasos para publicar. Su nombre es también el de la dirección: /publicar/quando. */
export const steps = ['servicos', 'quando', 'pagamento', 'revisao'] as const;
export type Step = (typeof steps)[number];

/** Un trabajo que se está llenando. Las fechas y las horas empiezan vacías, y las horas quedan como se escriben. */
export type JobDraft = Omit<Job, 'zone_id' | 'job_skills'> & {
  zone_id: string | null;
  job_skills: (Omit<AskedSkill, 'level'> & { level: Level | null })[]; // null: ya lo eligió, pero falta el nivel.
};

/** Empieza vacío, o igual a otro trabajo salvo por las fechas. */
export function newDraft(zoneId: string | null, similar?: Job | null): JobDraft {
  return {
    id: crypto.randomUUID(),
    zone_id: similar?.zone_id ?? zoneId,
    starts_on: '',
    ends_on: '',
    weekdays: [],
    starts_at: similar?.starts_at.slice(0, 5) ?? '',
    ends_at: similar?.ends_at.slice(0, 5) ?? '',
    pay_unit: similar?.pay_unit ?? 'day',
    pay_cents: similar?.pay_cents ?? 0,
    details: similar?.details ?? '',
    job_skills: similar?.job_skills ?? [],
  };
}

/** Las condiciones de un trabajo, para proponer otras. */
export function newProposal(job: Job): JobDraft {
  return { ...job, id: crypto.randomUUID(), starts_at: job.starts_at.slice(0, 5), ends_at: job.ends_at.slice(0, 5) };
}

/** El trabajo como quedaría publicado: empieza y termina en un día en que se trabaja. */
export function toJob(draft: JobDraft): Job {
  const days = workDays(draft);
  return {
    ...draft,
    zone_id: draft.zone_id ?? '',
    starts_on: days[0] ?? '',
    ends_on: days.at(-1) ?? '',
    starts_at: parseTime(draft.starts_at) ?? '',
    ends_at: parseTime(draft.ends_at) ?? '',
    details: draft.details.trim(),
    job_skills: draft.job_skills.filter((skill): skill is AskedSkill => skill.level !== null),
  };
}

/** Texto del problema de cada campo que falta o está mal. */
export type DraftProblems = Partial<Record<keyof JobDraft, TranslationKey>>;

export function checkStep(step: Step, draft: JobDraft, now = new Date()): DraftProblems {
  const problems: DraftProblems = {};
  switch (step) {
    case 'servicos':
      if (!draft.job_skills.length) problems.job_skills = 'publish.servicesMissing';
      else if (draft.job_skills.some(({ level }) => !level)) problems.job_skills = 'publish.levelMissing';
      else if (!draft.job_skills.some(({ required }) => required)) problems.job_skills = 'publish.requiredMissing';
      break;
    case 'quando': {
      const job = toJob(draft);
      if (!draft.zone_id) problems.zone_id = 'profile.zoneMissing';
      if (!draft.starts_on) problems.starts_on = 'publish.dayMissing';
      else if (!draft.weekdays.length) problems.weekdays = 'publish.weekdayMissing';
      if (!job.starts_at) problems.starts_at = 'publish.timeInvalid';
      else if (job.starts_on && startOf(job) <= now) problems.starts_at = 'publish.past';
      if (!job.ends_at) problems.ends_at = 'publish.timeInvalid';
      else if (job.ends_at === job.starts_at) problems.ends_at = 'publish.sameTime';
      break;
    }
    case 'pagamento':
      if (draft.pay_cents < MIN_PAY_CENTS || draft.pay_cents > MAX_PAY_CENTS) problems.pay_cents = 'publish.payInvalid';
      break;
  }
  return problems;
}

type JobDraftValue = { draft: JobDraft; change: (changes: Partial<JobDraft>) => void };

const JobDraftContext = createContext<JobDraftValue | null>(null);

export function useJobDraft() {
  const value = use(JobDraftContext);
  if (!value) throw new Error('Falta JobDraftProvider');
  return value;
}

/** Guarda lo que se va llenando mientras se pasa de un paso a otro. */
export function JobDraftProvider({ initial, children }: PropsWithChildren<{ initial: () => JobDraft }>) {
  const [draft, setDraft] = useState(initial);
  const change = (changes: Partial<JobDraft>) => setDraft((previous) => ({ ...previous, ...changes }));
  return <JobDraftContext value={{ draft, change }}>{children}</JobDraftContext>;
}
