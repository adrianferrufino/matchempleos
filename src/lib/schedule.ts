import type { Database } from './database.types';

/**
 * Cuándo se trabaja, en hora de Brasilia: los `weekdays` (1 es lunes) que caen entre dos fechas.
 * Si `ends_at` no es posterior a `starts_at`, se termina al día siguiente.
 */
export type Schedule = Pick<
  Database['public']['Tables']['jobs']['Row'],
  'starts_on' | 'ends_on' | 'weekdays' | 'starts_at' | 'ends_at'
>;

const BRASILIA = '-03:00'; // Brasil no cambia la hora desde 2019. La base lo vuelve a comprobar.
const HOUR_MS = 3_600_000;

const toDay = (date: Date) => date.toISOString().slice(0, 10);

export function today(now = Date.now()) {
  return toDay(new Date(now - 3 * HOUR_MS));
}

export function addDays(day: string, count: number) {
  return toDay(new Date(Date.parse(day) + count * 24 * HOUR_MS));
}

/** 1 es lunes y 7, domingo. */
export function weekdayOf(day: string) {
  return new Date(day).getUTCDay() || 7;
}

export function daysBetween(from: string, to: string) {
  const days: string[] = [];
  for (let day = from; day && day <= to; day = addDays(day, 1)) days.push(day);
  return days;
}

export function workDays({ starts_on, ends_on, weekdays }: Schedule) {
  return daysBetween(starts_on, ends_on).filter((day) => weekdays.includes(weekdayOf(day)));
}

export function endsNextDay({ starts_at, ends_at }: Schedule) {
  return ends_at <= starts_at;
}

export function hoursPerDay(schedule: Schedule) {
  const [starts, ends] = [schedule.starts_at, schedule.ends_at].map((time) => {
    const [hours, minutes] = time.split(':').map(Number);
    return hours + minutes / 60;
  });
  return ends - starts + (endsNextDay(schedule) ? 24 : 0);
}

export function startOf({ starts_on, starts_at }: Schedule) {
  return new Date(`${starts_on}T${starts_at}${BRASILIA}`);
}

/** Pone los dos puntos mientras se escribe: "1730" → "17:30". */
export function formatTime(text: string) {
  const digits = text.replace(/\D/g, '').slice(0, 4);
  return digits.length > 2 ? `${digits.slice(0, -2)}:${digits.slice(-2)}` : digits;
}

/** "8", "8:00" u "08:00" → "08:00", o null si esa hora no existe. */
export function parseTime(text: string) {
  const [hours, minutes = '00'] = text.split(':');
  const time = `${hours.padStart(2, '0')}:${minutes}`;
  return hours && /^([01]\d|2[0-3]):[0-5]\d$/.test(time) ? time : null;
}
