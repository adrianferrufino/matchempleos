import type { APIRequestContext } from '@playwright/test';
import { createClient } from '@supabase/supabase-js';

import type { Database } from '../src/lib/database.types';
import { addDays, today } from '../src/lib/schedule';
import { lastLink } from './correo';

// Son las mismas en toda instalación local de Supabase.
export const SUPABASE_URL = 'http://127.0.0.1:54321';
export const SUPABASE_KEY = 'sb_publishable_ACJWlzQHlZjBrEguHvfOxg_3BJgxAaH';

export const PASSWORD = 'uma-senha-boa';
export const newEmail = () => `${crypto.randomUUID()}@exemplo.com`;
export const nextWeek = addDays(today(), 7);

type Args = Database['public']['Functions'];

/** Crea una cuenta confirmada, todavía sin perfil, sin pasar por las pantallas. */
export async function createAccount(request: APIRequestContext) {
  const client = createClient<Database>(SUPABASE_URL, SUPABASE_KEY, { auth: { persistSession: false } });
  const email = newEmail();
  await client.auth.signUp({ email, password: PASSWORD });
  await request.get(await lastLink(request, email), { maxRedirects: 0 });
  const { data, error } = await client.auth.signInWithPassword({ email, password: PASSWORD });
  if (error) throw error;
  return { client, email, id: data.user.id };
}

/** Un profesional de Guará que puede trabajar siempre. */
export async function createWorker(
  request: APIRequestContext,
  profile: Pick<Args['save_worker_profile']['Args'], 'p_full_name'> &
    Partial<Args['save_worker_profile']['Args']> & { skills: string[] },
) {
  const { skills, ...others } = profile;
  const account = await createAccount(request);
  await account.client
    .rpc('save_worker_profile', {
      p_birth_date: '1990-05-20',
      p_zone_id: 'guara',
      p_about: '',
      p_skills: skills.map((skill_id) => ({ skill_id, level: 'intermediate' })),
      p_availability: [1, 2, 3, 4, 5, 6, 7].flatMap((weekday) =>
        ['morning', 'afternoon', 'night'].map((shift) => ({ weekday, shift })),
      ),
      ...others,
    })
    .throwOnError();
  return account;
}

type Account = Awaited<ReturnType<typeof createAccount>>;

export const markInterest = ({ client }: Account, jobId: string) =>
  client.rpc('decide', { p_job_id: jobId, p_status: 'interested' }).throwOnError();

/** Lo que se publica y se acuerda si una prueba no dice otra cosa. */
export const terms = {
  p_starts_on: nextWeek,
  p_ends_on: nextWeek,
  p_weekdays: [1, 2, 3, 4, 5, 6, 7],
  p_starts_at: '08:00',
  p_ends_at: '17:00',
  p_pay_unit: 'day',
  p_pay_cents: 18000,
} satisfies Partial<Args['publish_job']['Args']>;

/** Una empresa de Guará que publica trabajos para la semana que viene. */
export async function createEmployer(request: APIRequestContext, company: string) {
  const account = await createAccount(request);
  await account.client
    .rpc('save_employer_profile', {
      p_full_name: 'Carlos Lima',
      p_birth_date: '1985-01-10',
      p_kind: 'company',
      p_company_name: company,
      p_zone_id: 'guara',
      p_about: 'Fazemos festas no Distrito Federal.',
    })
    .throwOnError();
  const publish = async (skill: string, changes: Partial<Args['publish_job']['Args']> = {}) => {
    const id = crypto.randomUUID();
    await account.client
      .rpc('publish_job', {
        p_id: id,
        p_zone_id: 'guara',
        ...terms,
        p_details: 'Levar avental.',
        p_skills: [{ skill_id: skill, level: 'basic', required: true }],
        ...changes,
      })
      .throwOnError();
    return id;
  };
  const choose = async (jobId: string, worker: Account) =>
    (await account.client.rpc('choose_worker', { p_job_id: jobId, p_worker_id: worker.id }).throwOnError()).data;
  /** Cierra un acuerdo con un interesado, con las condiciones publicadas. */
  const agree = async (jobId: string, worker: Account) => {
    const dealId = await choose(jobId, worker);
    const proposalId = crypto.randomUUID();
    await worker.client
      .rpc('propose', { p_id: proposalId, p_negotiation_id: dealId, ...terms, p_phone: '61999998888' })
      .throwOnError();
    await account.client
      .rpc('accept_proposal', { p_proposal_id: proposalId, p_phone: '6133334444', p_address: 'QI 9, casa 12' })
      .throwOnError();
    return dealId;
  };
  /** Para que lo publicado no aparezca en otra corrida de las pruebas. */
  const closeAll = async () => {
    const { data } = await account.client.from('jobs').select('id').is('closed_at', null).throwOnError();
    await Promise.all(data.map(({ id }) => account.client.rpc('close_job', { p_job_id: id })));
  };
  return { ...account, publish, choose, agree, closeAll };
}
