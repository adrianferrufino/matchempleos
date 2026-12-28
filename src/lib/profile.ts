import type { SupabaseClient } from '@supabase/supabase-js';

import { Constants, type Database } from './database.types';
import type { MinimumWage } from './pay';
import { server, supabase } from './supabase';
import { formatDate, parseDate } from './validation';

type Enums = Database['public']['Enums'];
type Client = SupabaseClient<Database>;

export type Role = Enums['user_role'];
export type Level = Enums['skill_level'];
export type Shift = Enums['day_shift'];
export type EmployerKind = Enums['employer_kind'];
/** Turno de un día de la semana. "1-morning" es el lunes por la mañana. */
export type Slot = `${number}-${Shift}`;

export const { skill_level: levels, day_shift: shifts, employer_kind: employerKinds } = Constants.public.Enums;
export const weekdays = [1, 2, 3, 4, 5, 6, 7] as const;

/** Sirve para el perfil guardado y para el que se está llenando. Los campos del otro rol quedan vacíos. */
export type Profile = {
  role: Role;
  fullName: string;
  birthDate: string; // Como se escribe: 31/12/1990.
  zoneId: string | null;
  about: string;
  // Solo profesionales.
  maxDistanceKm: number | null; // null: todo el Distrito Federal.
  skills: Record<string, Level | null>; // null: ya la eligió, pero le falta el nivel.
  availability: Slot[];
  // Solo contratantes.
  kind: EmployerKind;
  companyName: string;
};

export type Zone = { id: string; name: string; state: string; allows_jobs: boolean; neighborhoods: string };
export type Skill = { id: string; name_pt: string; name_es: string };
export type Trade = Skill & { skills: Skill[] };
export type Catalog = { zones: Zone[]; trades: Trade[]; wages: MinimumWage[] };

export function emptyProfile(role: Role): Profile {
  return {
    role,
    fullName: '',
    birthDate: '',
    zoneId: null,
    about: '',
    maxDistanceKm: null,
    skills: {},
    availability: [],
    kind: 'person',
    companyName: '',
  };
}

export async function fetchCatalog(client: Client): Promise<Catalog> {
  const [zones, trades, wages] = await Promise.all([
    client.from('zones').select('id, name, state, allows_jobs, neighborhoods').throwOnError(),
    client
      .from('trades')
      .select('id, name_pt, name_es, skills (id, name_pt, name_es)')
      .order('position')
      .order('position', { referencedTable: 'skills' })
      .throwOnError(),
    client.from('minimum_wages').select().throwOnError(),
  ]);
  return {
    zones: zones.data.sort((a, b) => a.name.localeCompare(b.name, 'pt')),
    trades: trades.data,
    wages: wages.data,
  };
}

export async function fetchProfile(client: Client, userId: string): Promise<Profile | null> {
  const { data } = await client
    .from('profiles')
    .select(
      `role, full_name,
      personal_data (birth_date),
      worker_profiles (
        zone_id, max_distance_km, about,
        worker_skills (skill_id, level),
        worker_availability (weekday, shift)
      ),
      employer_profiles (zone_id, about, kind, company_name)`,
    )
    .eq('id', userId)
    .maybeSingle()
    .throwOnError();
  if (!data) return null;

  const { worker_profiles: worker, employer_profiles: employer } = data;
  const profile = emptyProfile(data.role);
  profile.fullName = data.full_name;
  profile.birthDate = formatDate((data.personal_data?.birth_date ?? '').split('-').reverse().join(''));
  if (worker) {
    profile.zoneId = worker.zone_id;
    profile.about = worker.about;
    profile.maxDistanceKm = worker.max_distance_km;
    profile.skills = Object.fromEntries(worker.worker_skills.map(({ skill_id, level }) => [skill_id, level]));
    profile.availability = worker.worker_availability.map(({ weekday, shift }): Slot => `${weekday}-${shift}`);
  }
  if (employer) {
    profile.zoneId = employer.zone_id;
    profile.about = employer.about;
    profile.kind = employer.kind;
    profile.companyName = employer.company_name ?? '';
  }
  return profile;
}

/** Kilómetros en línea recta desde una zona hasta cada zona con empleos. */
export async function fetchDistances(zoneId: string) {
  const { data } = await server()
    .from('zone_distances')
    .select('to_zone, km')
    .eq('from_zone', zoneId)
    .order('km')
    .throwOnError();
  return data;
}

/** Guarda el perfil completo de una vez y lo devuelve como quedó, o null si falló. */
export async function saveProfile(draft: Profile): Promise<Profile | null> {
  if (!supabase) return null;
  const profile: Profile = {
    ...draft,
    fullName: draft.fullName.trim(),
    companyName: draft.kind === 'company' ? draft.companyName.trim() : '',
    about: draft.about.trim(),
  };
  const common = {
    p_full_name: profile.fullName,
    p_birth_date: parseDate(profile.birthDate) ?? '',
    p_zone_id: profile.zoneId ?? '',
    p_about: profile.about,
  };
  const { error } =
    profile.role === 'worker'
      ? await supabase.rpc('save_worker_profile', {
          ...common,
          p_max_distance_km: profile.maxDistanceKm ?? undefined,
          p_skills: Object.entries(profile.skills).map(([skill_id, level]) => ({ skill_id, level })),
          p_availability: profile.availability.map((slot) => {
            const [weekday, shift] = slot.split('-');
            return { weekday, shift };
          }),
        })
      : await supabase.rpc('save_employer_profile', {
          ...common,
          p_kind: profile.kind,
          p_company_name: profile.companyName || undefined,
        });
  if (error) console.warn(`No se guardó el perfil: ${error.code} ${error.message}`);
  return error ? null : profile;
}
