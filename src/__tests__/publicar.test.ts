import { checkStep, newDraft, toJob, type JobDraft } from '@/lib/job-draft';
import { formatAmount, formatMoney, hourCents, minimumHourCents, parseAmount, totalCents } from '@/lib/pay';
import { endsNextDay, formatTime, hoursPerDay, parseTime, today, workDays } from '@/lib/schedule';

/** Lunes, miércoles y viernes, del domingo 3 al domingo 10 de enero de 2027. */
const draft: JobDraft = {
  ...newDraft('guara'),
  starts_on: '2027-01-03',
  ends_on: '2027-01-10',
  weekdays: [1, 3, 5],
  starts_at: '8',
  ends_at: '17:30',
  pay_unit: 'day',
  pay_cents: 18000,
  details: ' Dois quartos. ',
  job_skills: [
    { skill_id: 'pintura', level: 'basic', required: true },
    { skill_id: 'alvenaria', level: 'basic', required: false },
  ],
};
const job = toJob(draft);

it('cuenta solo los días elegidos entre las dos fechas', () => {
  expect(workDays(draft)).toEqual(['2027-01-04', '2027-01-06', '2027-01-08']);
});

it('publica desde el primer día de trabajo hasta el último, con las horas completas', () => {
  expect(job).toMatchObject({
    starts_on: '2027-01-04',
    ends_on: '2027-01-08',
    starts_at: '08:00',
    ends_at: '17:30',
    details: 'Dois quartos.',
  });
});

it('un horario que termina antes de empezar sigue al día siguiente', () => {
  expect(hoursPerDay(job)).toBe(9.5);
  const night = { ...job, starts_at: '18:00', ends_at: '01:30' };
  expect([endsNextDay(night), hoursPerDay(night)]).toEqual([true, 7.5]);
});

it('usa la fecha de Brasilia aunque en Londres ya sea mañana', () => {
  expect(today(Date.parse('2027-01-02T02:59:00Z'))).toBe('2027-01-01');
  expect(today(Date.parse('2027-01-02T03:00:00Z'))).toBe('2027-01-02');
});

it('completa la hora mientras se escribe y rechaza las que no existen', () => {
  expect(['8', '08', '080', '0800', '08:001'].map(formatTime)).toEqual(['8', '08', '0:80', '08:00', '08:00']);
  expect(['8', '8:05', '23:59', '00:00'].map(parseTime)).toEqual(['08:00', '08:05', '23:59', '00:00']);
  for (const text of ['', '24', '24:00', '8:60', '0:80', '8:5', ':30']) expect(parseTime(text)).toBeNull();
});

it('escribe los montos en reales, con los centavos entrando por la derecha', () => {
  expect(['', '5', '18050', 'R$ 1.234,56'].map((typed) => formatAmount(parseAmount(typed)))).toEqual([
    '',
    '0,05',
    '180,50',
    '1.234,56',
  ]);
  expect([18000, 1850].map(formatMoney).map((money) => money.replace(/\s/, ' '))).toEqual(['R$ 180', 'R$ 18,50']);
});

it('calcula el total y cuánto sale la hora', () => {
  const hourly = { ...job, pay_unit: 'hour' as const, pay_cents: 2000 };
  const monthly = { ...job, pay_unit: 'month' as const, pay_cents: 142500 };
  expect([job, hourly, monthly].map(totalCents)).toEqual([54000, 57000, null]);
  expect([job, hourly, monthly].map(hourCents).map(Math.floor)).toEqual([1894, 2000, 1000]);
});

it('compara con el salario mínimo que rige en la fecha del trabajo', () => {
  const wages = [
    { valid_from: '2027-01-01', hour_cents: 830 },
    { valid_from: '2026-01-01', hour_cents: 737 },
  ];
  expect(['2025-12-31', '2026-12-31', '2027-01-01'].map((day) => minimumHourCents(wages, day))).toEqual([0, 737, 830]);
});

it('pide lo que falta en cada paso', () => {
  const empty = newDraft(null);
  expect(checkStep('servicos', empty)).toEqual({ job_skills: 'publish.servicesMissing' });
  expect(checkStep('quando', empty)).toEqual({
    zone_id: 'profile.zoneMissing',
    starts_on: 'publish.dayMissing',
    starts_at: 'publish.timeInvalid',
    ends_at: 'publish.timeInvalid',
  });
  expect(checkStep('pagamento', empty)).toEqual({ pay_cents: 'publish.payInvalid' });

  const [painting, masonry] = draft.job_skills;
  const withSkills = (...job_skills: JobDraft['job_skills']) => checkStep('servicos', { ...draft, job_skills });
  expect(withSkills(painting, { ...masonry, level: null })).toEqual({ job_skills: 'publish.levelMissing' });
  expect(withSkills(masonry)).toEqual({ job_skills: 'publish.requiredMissing' });
});

it('no deja publicar un trabajo que ya empezó', () => {
  // El primer día de trabajo es el lunes 4 a las 8:00 de Brasilia.
  expect(checkStep('quando', draft, new Date('2027-01-04T10:59:00Z'))).toEqual({});
  expect(checkStep('quando', draft, new Date('2027-01-04T11:00:00Z'))).toEqual({ starts_at: 'publish.past' });
  expect(checkStep('quando', { ...draft, weekdays: [] })).toMatchObject({ weekdays: 'publish.weekdayMissing' });
  expect(checkStep('quando', { ...draft, ends_at: '08:00' }, new Date(0))).toEqual({ ends_at: 'publish.sameTime' });
});

it('un trabajo parecido copia todo menos las fechas', () => {
  const similar = newDraft('gama', { ...job, id: 'a', starts_at: '08:00:00', ends_at: '17:30:00' });
  expect(similar).toEqual({
    ...job,
    id: expect.not.stringMatching(/^a$/),
    starts_on: '',
    ends_on: '',
    weekdays: [],
  });
});
