import { useLanguage } from '@/i18n';
import type { AskedSkill, Job } from '@/lib/jobs';
import { formatMoney, totalCents } from '@/lib/pay';
import { shifts, weekdays } from '@/lib/profile';
import { daysBetween, endsNextDay, hoursPerDay, workDays } from '@/lib/schedule';
import { useAccount } from '@/lib/session';

const NAMED_SKILLS = 2;
const locales = { pt: 'pt-BR', es: 'es' };

/** Escribe los datos de un trabajo en el idioma de la persona. */
export function useJobTexts() {
  const { language, t } = useLanguage();
  const { trades, zones } = useAccount().catalog;
  const skills = trades.flatMap((trade) => trade.skills);

  const formatDay = (day: string, format: Intl.DateTimeFormatOptions) =>
    new Date(day).toLocaleDateString(locales[language], { timeZone: 'UTC', ...format });
  const shortDay = (day: string) => formatDay(day, { weekday: 'short', day: 'numeric', month: 'short' });

  /** Primero lo indispensable, y siempre en el orden del catálogo. */
  const inOrder = (asked: AskedSkill[]) => {
    const position = ({ skill_id, required }: AskedSkill) =>
      skills.findIndex(({ id }) => id === skill_id) + (required ? 0 : skills.length);
    return [...asked].sort((a, b) => position(a) - position(b));
  };
  const skillName = (skillId: string) => skills.find(({ id }) => id === skillId)?.[`name_${language}`] ?? '';

  return {
    formatDay,
    inOrder,
    skillName,
    title: ({ job_skills }: Pick<Job, 'job_skills'>) => {
      const names = inOrder(job_skills)
        .filter(({ required }) => required)
        .map(({ skill_id }) => skillName(skill_id));
      const hidden = names.length - NAMED_SKILLS;
      return names.slice(0, NAMED_SKILLS).join(', ') + (hidden > 0 ? ` ${t('common.more', { count: hidden })}` : '');
    },
    pay: (job: Job) => t(`job.${job.pay_unit}Pay`, { amount: formatMoney(job.pay_cents) }),
    total: (job: Job) => {
      const total = totalCents(job);
      return total && total !== job.pay_cents ? t('job.total', { amount: formatMoney(total) }) : null;
    },
    dates: ({ starts_on, ends_on }: Pick<Job, 'starts_on' | 'ends_on'>) =>
      starts_on === ends_on ? shortDay(starts_on) : `${shortDay(starts_on)} – ${shortDay(ends_on)}`,
    /** "5 días", y cuáles son si entre las fechas hay días libres. */
    days: (job: Job) => {
      const days = workDays(job);
      const count = t('job.days', { count: days.length });
      if (days.length === daysBetween(job.starts_on, job.ends_on).length) return count;
      const names = days.slice(0, job.weekdays.length).map((day) => formatDay(day, { weekday: 'short' }));
      return `${count}: ${names.join(' ')}`;
    },
    hours: (job: Job) => `${job.starts_at.slice(0, 5)} – ${job.ends_at.slice(0, 5)}`,
    hoursPerDay: (job: Job) => {
      const hours = hoursPerDay(job).toLocaleString(locales[language], { maximumFractionDigits: 1 });
      return t('job.hoursPerDay', { hours }) + (endsNextDay(job) ? `. ${t('job.nextDay')}` : '');
    },
    /** Cuándo pasó algo, en la hora del dispositivo. */
    moment: (instant: string) =>
      new Date(instant).toLocaleString(locales[language], {
        day: 'numeric',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
      }),
    /** El día en que pasó algo, en la hora del dispositivo. */
    day: (instant: string) =>
      new Date(instant).toLocaleDateString(locales[language], { weekday: 'short', day: 'numeric', month: 'short' }),
    /** Lo mismo dentro de una frase: "10 de janeiro". */
    longDay: (instant: string) =>
      new Date(instant).toLocaleDateString(locales[language], { day: 'numeric', month: 'long' }),
    clock: (instant: string) =>
      new Date(instant).toLocaleTimeString(locales[language], { hour: '2-digit', minute: '2-digit' }),
    zone: ({ zone_id }: Pick<Job, 'zone_id'>) => zones.find(({ id }) => id === zone_id)?.name ?? '',
    slots: (slots: string[]) =>
      weekdays
        .flatMap((weekday) => shifts.map((shift) => ({ weekday, shift })))
        .filter(({ weekday, shift }) => slots.includes(`${weekday}-${shift}`))
        .map(({ weekday, shift }) => `${t(`weekdays.d${weekday}`)}, ${t(`shifts.${shift}`)}`)
        .join(' · '),
  };
}
