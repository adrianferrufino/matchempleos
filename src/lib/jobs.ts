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
type DealRow = Schema['Views']['deals']['Row'];
/** Lo que se muestra de una negociación al mirar su trabajo. */
export type JobDeal = Pick<DealRow, 'id' | 'worker_id' | 'status' | 'other_name' | 'finishes_at' | 'cancelled_by'>;
type Deals = { deals: JobDeal[] }; // Solo aquellas en las que participa quien mira.

/** Lo que se muestra de un trabajo, esté publicado o por publicar. */
export type Job = Schedule & Pay & Pick<JobRow, 'id' | 'zone_id' | 'details'> & Asks;
/** Un trabajo como lo ve un profesional: con lo que combina y lo que le falta. */
export type Offer = Schema['Views']['offers']['Row'] & Asks & Deals;
/** Un trabajo como lo ve quien lo publicó. La cuenta es la de interesados. */
export type OwnJob = JobRow & Asks & Deals & { matches: { count: number }[] };

export type OfferList = 'suggested' | 'all' | 'interested';
export type Decision = { offer: Offer; status: Schema['Enums']['match_status'] };

const PAGE = 20;
const NOTICES = 50;
export const MAX_REVIEW_NOTE = 300; // Igual que en la tabla `matches`.
export const ASKED = 'job_skills (skill_id, level, required)';
const DEALS = 'deals (id, worker_id, status, other_name, finishes_at, cancelled_by)';
const OFFER = `*, ${ASKED}, ${DEALS}` as const;
const OWN_JOB = `*, ${ASKED}, ${DEALS}, matches (count)` as const;

/** Una lista que puede ser larga: se pide de a una página. */
export function usePages<T>(
  queryKey: string[],
  fetchPage: (from: number, to: number) => PromiseLike<{ data: T[] }>,
  size = PAGE,
) {
  return useInfiniteQuery({
    queryKey,
    queryFn: async ({ pageParam }) => (await fetchPage(pageParam, pageParam + size - 1)).data,
    initialPageParam: 0,
    getNextPageParam: (last, pages) => (last.length === size ? pages.length * size : undefined),
  });
}

export function useOffers(list: OfferList) {
  return usePages<Offer>(['offers', list], (from, to) => {
    const offers = server().from('offers').select(OFFER);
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
      (await server().from('offers').select(OFFER).eq('id', id).maybeSingle().throwOnError()).data,
  });
}

export function useOwnJobs(list: 'open' | 'closed') {
  return usePages<OwnJob>(['jobs', list], (from, to) => {
    const now = new Date().toISOString();
    const jobs = server().from('jobs').select(OWN_JOB);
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
      (await server().from('jobs').select(OWN_JOB).eq('id', id).maybeSingle().throwOnError()).data,
  });
}

export function isOpen(job: Pick<JobRow, 'closed_at' | 'begins_at'>) {
  return !job.closed_at && new Date(job.begins_at) > new Date();
}

/** Por qué ya no está abierto para quien lo mira. */
export function endOf(job: OwnJob | Offer) {
  // El profesional que canceló su acuerdo no vuelve a ese trabajo, aunque siga abierto para los demás.
  const hasCancelled = 'open' in job && job.deals.some(({ cancelled_by, worker_id }) => cancelled_by === worker_id);
  if (hasCancelled) return 'offers.cancelled';
  const wasClosed = ('closed_at' in job && job.closed_at) || new Date(job.begins_at) > new Date();
  return wasClosed ? 'job.closed' : 'job.started';
}

/** Si el trabajo acordado ya terminó. */
export function isFinished({ finishes_at, cancelled_by }: Pick<DealRow, 'finishes_at' | 'cancelled_by'>) {
  return !cancelled_by && !!finishes_at && new Date(finishes_at) <= new Date();
}

/** La negociación abierta de un trabajo, o su acuerdo aunque ya se haya cumplido. Hay una sola a la vez. */
export function dealOf({ deals }: Deals) {
  return deals.find((deal) => deal.status !== 'ended' || isFinished(deal));
}

export type Applicant = NonNullable<ReturnType<typeof useApplicants>['data']>[number];

/** Los profesionales interesados en un trabajo, del más compatible al menos. Al final, los que pidieron una revisión. */
export function useApplicants(jobId: string) {
  return useQuery({
    queryKey: ['jobs', 'applicants', jobId],
    queryFn: async () => {
      const { data } = await server()
        .from('applicants')
        .select('*, worker_profiles (zone_id, profiles (full_name), worker_skills (skill_id, level))')
        .eq('job_id', jobId)
        .order('score', { ascending: false })
        .order('decided_at')
        .throwOnError();
      return [...data.filter(({ review_note }) => !review_note), ...data.filter(({ review_note }) => review_note)];
    },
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
          .select(`*, jobs!inner (starts_on, ${ASKED}), worker_profiles (profiles (full_name)), deals (other_name)`)
          .order('created_at', { ascending: false })
          .limit(NOTICES)
          .throwOnError()
      ).data,
  });
}

type NoticeRow = Schema['Tables']['notifications']['Row'];

/** Da por leídos los avisos de una negociación o, con null, los que no son de ninguna. */
export async function markNoticesRead(dealId: string | null) {
  const notices = queryClient.getQueryData<NoticeRow[]>(['notices']) ?? [];
  const unread = notices
    .filter(({ negotiation_id, read_at }) => negotiation_id === dealId && !read_at)
    .map(({ id }) => id);
  if (!unread.length) return;
  await server().from('notifications').update({ read_at: new Date().toISOString() }).in('id', unread);
  await queryClient.invalidateQueries({ queryKey: ['notices'] });
}

/** Todo cambio puede mover un trabajo de lista, así que después se pide todo de nuevo. */
export const onSettled = () => queryClient.invalidateQueries();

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

/** Marca interés en un trabajo que no combina, con una explicación para que decida quien lo publicó. */
export function useAskReview(jobId: string) {
  return useMutation({
    mutationFn: async (note: string) => {
      await server().rpc('ask_review', { p_job_id: jobId, p_note: note }).throwOnError();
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

/** Las fechas, el horario y el pago, como los reciben las funciones del servidor. */
export const termArgs = (job: Schedule & Pay) => ({
  p_starts_on: job.starts_on,
  p_ends_on: job.ends_on,
  p_weekdays: job.weekdays,
  p_starts_at: job.starts_at,
  p_ends_at: job.ends_at,
  p_pay_unit: job.pay_unit,
  p_pay_cents: job.pay_cents,
});

export function usePublish() {
  return useMutation({
    mutationFn: async (job: Job) => {
      await server()
        .rpc('publish_job', {
          p_id: job.id,
          p_zone_id: job.zone_id,
          p_skills: job.job_skills,
          p_details: job.details,
          ...termArgs(job),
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

/** Las negociaciones con algo que la persona todavía no vio. */
export function useUnreadDeals() {
  return useNotices().data?.flatMap(({ negotiation_id, read_at }) => (read_at ? [] : [negotiation_id])) ?? [];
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
