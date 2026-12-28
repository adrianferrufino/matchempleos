import { useInfiniteQuery, useMutation, useMutationState, useQuery } from '@tanstack/react-query';
import { useEffect } from 'react';

import type { Database } from './database.types';
import type { Pay } from './pay';
import type { Level } from './profile';
import { queryClient } from './query';
import type { Schedule } from './schedule';
import { server } from './supabase';

type Schema = Database['public'];
type JobRow = Schema['Tables']['jobs']['Row'];

export type AskedSkill = { skill_id: string; level: Level; required: boolean };
type Asks = { job_skills: AskedSkill[] };

/** Lo que se muestra de un trabajo, esté publicado o por publicar. */
export type Job = Schedule & Pay & Pick<JobRow, 'id' | 'zone_id' | 'details'> & Asks;
/** Un trabajo como lo ve un profesional: con lo que combina y lo que le falta. */
export type Offer = Schema['Views']['offers']['Row'] & Asks;
/** Un trabajo como lo ve quien lo publicó. La cuenta es la de interesados. */
export type OwnJob = JobRow & Asks & { matches: { count: number }[] };

export type OfferList = 'suggested' | 'all' | 'interested';
export type Decision = { offer: Offer; status: Schema['Enums']['match_status'] };

const PAGE = 20;
const NOTICES = 50;
const ASKED = 'job_skills (skill_id, level, required)';

/** Una lista que puede ser larga: se pide de a una página. */
function usePages<T>(queryKey: string[], fetchPage: (from: number, to: number) => PromiseLike<{ data: T[] }>) {
  return useInfiniteQuery({
    queryKey,
    queryFn: async ({ pageParam }) => (await fetchPage(pageParam, pageParam + PAGE - 1)).data,
    initialPageParam: 0,
    getNextPageParam: (last, pages) => (last.length === PAGE ? pages.length * PAGE : undefined),
  });
}

export function useOffers(list: OfferList) {
  return usePages<Offer>(['offers', list], (from, to) => {
    const offers = server().from('offers').select(`*, ${ASKED}`);
    const filtered = {
      suggested: () =>
        offers
          .match({ open: true, compatible: true, status: 'pending' })
          .order('score', { ascending: false })
          .order('begins_at'),
      all: () => offers.eq('open', true).order('begins_at'),
      interested: () => offers.eq('status', 'interested').order('decided_at', { ascending: false }),
    }[list]();
    return filtered.order('id').range(from, to).throwOnError();
  });
}

export function useOffer(id: string) {
  return useQuery({
    queryKey: ['offers', 'one', id],
    queryFn: async () =>
      (await server().from('offers').select(`*, ${ASKED}`).eq('id', id).maybeSingle().throwOnError()).data,
  });
}

export function useOwnJobs(list: 'open' | 'closed') {
  return usePages<OwnJob>(['jobs', list], (from, to) => {
    const now = new Date().toISOString();
    const jobs = server().from('jobs').select(`*, ${ASKED}, matches (count)`);
    const filtered =
      list === 'open'
        ? jobs.is('closed_at', null).gt('begins_at', now).order('begins_at')
        : jobs.or(`closed_at.not.is.null,begins_at.lte.${now}`).order('begins_at', { ascending: false });
    return filtered.order('id').range(from, to).throwOnError();
  });
}

export function useOwnJob(id = '') {
  return useQuery({
    queryKey: ['jobs', 'one', id],
    enabled: !!id,
    queryFn: async (): Promise<OwnJob | null> =>
      (await server().from('jobs').select(`*, ${ASKED}, matches (count)`).eq('id', id).maybeSingle().throwOnError())
        .data,
  });
}

export function isOpen(job: OwnJob) {
  return !job.closed_at && new Date(job.begins_at) > new Date();
}

/** Por qué ya no está abierto. */
export function endOf(job: OwnJob | Offer) {
  const wasClosed = ('closed_at' in job && job.closed_at) || new Date(job.begins_at) > new Date();
  return wasClosed ? 'job.closed' : 'job.started';
}

/** Los profesionales interesados en un trabajo, del más compatible al menos. */
export function useApplicants(jobId: string) {
  return useQuery({
    queryKey: ['jobs', 'applicants', jobId],
    queryFn: async () =>
      (
        await server()
          .from('applicants')
          .select('*, worker_profiles (zone_id, profiles (full_name), worker_skills (skill_id, level))')
          .eq('job_id', jobId)
          .order('score', { ascending: false })
          .order('decided_at')
          .throwOnError()
      ).data,
  });
}

export function useNotices() {
  return useQuery({
    queryKey: ['notices'],
    queryFn: async () =>
      (
        await server()
          .from('notifications')
          // Sin `inner` llegarían avisos de trabajos que ya empezaron y que el profesional no puede abrir.
          .select(`*, jobs!inner (starts_on, ${ASKED}), worker_profiles (profiles (full_name))`)
          .order('created_at', { ascending: false })
          .limit(NOTICES)
          .throwOnError()
      ).data,
  });
}

/** Marca como leídos los avisos que la persona llegó a ver. */
export async function markNoticesRead() {
  const notices = queryClient.getQueryData<{ id: number; read_at: string | null }[]>(['notices']) ?? [];
  const unread = notices.filter(({ read_at }) => !read_at).map(({ id }) => id);
  if (!unread.length) return;
  await server().from('notifications').update({ read_at: new Date().toISOString() }).in('id', unread);
  await queryClient.invalidateQueries({ queryKey: ['notices'] });
}

/** Todo cambio puede mover un trabajo de lista, así que después se pide todo de nuevo. */
const onSettled = () => queryClient.invalidateQueries();

const DECIDE = ['decide'];

export function useDecide() {
  return useMutation({
    mutationKey: DECIDE,
    scope: { id: 'decide' }, // De a una y en orden: así deshacer nunca llega antes que la respuesta.
    mutationFn: async ({ offer, status }: Decision) => {
      await server().rpc('decide', { p_job_id: offer.id, p_status: status }).throwOnError();
    },
    onSettled,
  });
}

/** Los trabajos que el profesional ya respondió, mientras el servidor lo guarda. */
export function useAnswered() {
  return useMutationState({
    filters: { mutationKey: DECIDE, status: 'pending' },
    select: ({ state }) => (state.variables as Decision).offer.id,
  });
}

export function usePublish() {
  return useMutation({
    mutationFn: async (job: Job) => {
      await server()
        .rpc('publish_job', {
          p_id: job.id,
          p_zone_id: job.zone_id,
          p_starts_on: job.starts_on,
          p_ends_on: job.ends_on,
          p_weekdays: job.weekdays,
          p_starts_at: job.starts_at,
          p_ends_at: job.ends_at,
          p_pay_unit: job.pay_unit,
          p_pay_cents: job.pay_cents,
          p_skills: job.job_skills,
          p_details: job.details,
        })
        .throwOnError();
    },
    onSettled,
  });
}

export function useCloseJob() {
  return useMutation({
    mutationFn: async (id: string) => {
      await server().rpc('close_job', { p_job_id: id }).throwOnError();
    },
    onSettled,
  });
}

/** El servidor dice que algo cambió, sin decir qué: la app lo vuelve a pedir con sus permisos. */
export function useLiveUpdates(userId: string | null) {
  useEffect(() => {
    if (!userId) return;
    const client = server();
    const refresh = () => queryClient.invalidateQueries();
    let active = true;
    // El canal es privado: hay que identificarse antes de escuchar.
    client.realtime.setAuth().then(() => {
      if (!active) return;
      client
        .channel(`user:${userId}`, { config: { private: true } })
        .on('broadcast', { event: 'changed' }, refresh)
        // También al reconectar, por lo que haya pasado mientras tanto.
        .subscribe((status) => status === 'SUBSCRIBED' && refresh());
    });
    return () => {
      active = false;
      client.removeAllChannels();
    };
  }, [userId]);
}
