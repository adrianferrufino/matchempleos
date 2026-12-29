import { Constants, type Database } from './database.types';
import { hoursPerDay, workDays, type Schedule } from './schedule';

export const payUnits = Constants.public.Enums.pay_unit;
export type Pay = Pick<Database['public']['Tables']['jobs']['Row'], 'pay_unit' | 'pay_cents'>;
export type MinimumWage = Database['public']['Tables']['minimum_wages']['Row'];

export const MIN_PAY_CENTS = 100; // Igual que en la tabla `jobs`.
export const MAX_PAY_CENTS = 5_000_000;

/** "R$ 180" o "R$ 18,50". Igual en los dos idiomas: es la moneda de Brasil. */
export function formatMoney(cents: number) {
  return (cents / 100).toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    minimumFractionDigits: cents % 100 ? 2 : 0,
  });
}

/** Los límites, para explicarlos si alguien se pasa. */
export const payLimits = { min: formatMoney(MIN_PAY_CENTS), max: formatMoney(MAX_PAY_CENTS) };

/** Mientras se escribe, los centavos entran por la derecha, como en las apps de los bancos: "18050" → "180,50". */
export function formatAmount(cents: number) {
  return cents ? (cents / 100).toLocaleString('pt-BR', { minimumFractionDigits: 2 }) : '';
}

export function parseAmount(text: string) {
  return Number(text.replace(/\D/g, '').slice(0, 9));
}

/** Lo que se paga por todo el trabajo. No se puede saber si el valor es por mes. */
export function totalCents(job: Pay & Schedule) {
  if (job.pay_unit === 'month') return null;
  const units = workDays(job).length * (job.pay_unit === 'hour' ? hoursPerDay(job) : 1);
  return Math.round(job.pay_cents * units);
}

/** Cuánto sale la hora. Un mes cuenta como 5 semanas, igual que en el salario mínimo por hora. */
export function hourCents(job: Pay & Schedule) {
  const hours = hoursPerDay(job);
  return job.pay_cents / { hour: 1, day: hours, month: hours * job.weekdays.length * 5 }[job.pay_unit];
}

/** El salario mínimo por hora que rige ese día. */
export function minimumHourCents(wages: MinimumWage[], day: string) {
  const inForce = wages.filter(({ valid_from }) => valid_from <= day).map(({ hour_cents }) => hour_cents);
  return Math.max(0, ...inForce);
}
