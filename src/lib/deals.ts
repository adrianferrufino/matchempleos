import { focusManager, useMutation, useMutationState, useQuery } from '@tanstack/react-query';
import { useIsFocused } from 'expo-router';
import { useEffect, useSyncExternalStore } from 'react';

import type { TranslationKey } from '@/i18n';

import type { Database } from './database.types';
import {
  ASKED,
  isFinished,
  markNoticesRead,
  onSettled,
  termArgs,
  useNotices,
  usePages,
  type AskedSkill,
  type Job,
} from './jobs';
import type { Role } from './profile';
import { queryClient } from './query';
import { server } from './supabase';
import { formatPhone, parsePhone } from './validation';

type Schema = Database['public'];
type Proposal = Schema['Tables']['proposals']['Row'];
type PublishedJob = Schema['Tables']['jobs']['Row'] & {
  job_skills: AskedSkill[];
  /** Quien contrata la ve siempre. El profesional, solo con un acuerdo. */
  job_addresses: { address: string } | null;
};

/** Una negociación, con el trabajo como se publicó y la propuesta vigente o aceptada. */
export type Deal = Schema['Views']['deals']['Row'] & { jobs: PublishedJob; proposals: Proposal | null };
/** Algo que pasó en una negociación. Solo las propuestas traen condiciones. */
export type Message = Schema['Tables']['messages']['Row'] & { proposals: Proposal | null };
/** Lo que la otra persona ve recién cuando hay acuerdo. La dirección la escribe solo quien contrata. */
export type Contact = { phone: string; address: string };

const MIN_ADDRESS = 5; // Lo mismo exige la tabla `job_addresses`.
const DEAL = `*, jobs (*, ${ASKED}, job_addresses (address)), proposals (*)` as const;
const MESSAGES = 50;

/** El trabajo con las condiciones de una propuesta o, sin ella, con las publicadas. */
export function termsOf(job: PublishedJob, proposal: Proposal | null): Job {
  return { ...job, ...proposal, id: job.id };
}

/** En qué está una negociación para quien la mira: "mine" si propuso y espera, "theirs" si le toca responder. */
export function stateOf(deal: Deal, userId: string) {
  if (deal.cancelled_by) return 'cancelled';
  if (isFinished(deal)) return 'finished';
  if (deal.status !== 'open') return deal.status;
  if (!deal.proposed_by) return 'new';
  return deal.proposed_by === userId ? 'mine' : 'theirs';
}

/** Hasta cuándo el contratante tiene que esperar la respuesta del profesional, o null si ya puede elegir a otro. */
export function deadlineOf({ status, respond_by }: Deal) {
  return status === 'open' && respond_by && new Date(respond_by) > new Date() ? respond_by : null;
}

export function checkContact({ phone, address }: Contact, role: Role) {
  const problems: Partial<Record<keyof Contact, TranslationKey>> = {};
  if (!parsePhone(phone)) problems.phone = 'contact.phoneInvalid';
  if (role === 'employer' && address.trim().length < MIN_ADDRESS) problems.address = 'contact.addressMissing';
  return problems;
}

export function useDeals() {
  return usePages<Deal>(['deals'], (from, to) =>
    server()
      .from('deals')
      .select(DEAL)
      .order('updated_at', { ascending: false })
      .order('id')
      .range(from, to)
      .throwOnError(),
  );
}

export function useDeal(id: string) {
  return useQuery({
    queryKey: ['deals', 'one', id],
    queryFn: async (): Promise<Deal | null> =>
      (await server().from('deals').select(DEAL).eq('id', id).maybeSingle().throwOnError()).data,
  });
}

/** La conversación, de lo último a lo primero. */
export function useMessages(dealId: string) {
  return usePages<Message>(
    ['deals', 'messages', dealId],
    (from, to) =>
      server()
        .from('messages')
        .select('*, proposals (*)')
        .eq('negotiation_id', dealId)
        .order('created_at', { ascending: false })
        .range(from, to)
        .throwOnError(),
    MESSAGES,
  );
}

/** El nombre completo y el teléfono de alguien. Si es la otra persona, el servidor los da solo con un acuerdo. */
export function usePerson(userId: string) {
  return useQuery({
    queryKey: ['person', userId],
    queryFn: async () => {
      const { data } = await server()
        .from('profiles')
        .select('full_name, contacts (phone)')
        .eq('id', userId)
        .maybeSingle()
        .throwOnError();
      return { name: data?.full_name ?? '', phone: formatPhone(data?.contacts?.phone ?? '') };
    },
  });
}

export function useSavePhone(userId: string) {
  return useMutation({
    mutationFn: async (phone: string) => {
      await server()
        .from('contacts')
        .upsert({ user_id: userId, phone: parsePhone(phone) ?? '' })
        .throwOnError();
    },
    onSettled,
  });
}

export function useChoose() {
  return useMutation({
    mutationFn: async ({ jobId, workerId }: { jobId: string; workerId: string }) =>
      (await server().rpc('choose_worker', { p_job_id: jobId, p_worker_id: workerId }).throwOnError()).data,
    onSettled,
  });
}

const contactArgs = ({ phone, address }: Contact) => ({
  p_phone: parsePhone(phone) ?? '',
  p_address: address || undefined,
});

export function usePropose(dealId: string) {
  return useMutation({
    mutationFn: async ({ job, contact }: { job: Job; contact: Contact }) => {
      await server()
        .rpc('propose', { p_id: job.id, p_negotiation_id: dealId, ...termArgs(job), ...contactArgs(contact) })
        .throwOnError();
    },
    onSettled,
  });
}

export function useAccept() {
  return useMutation({
    mutationFn: async ({ proposalId, contact }: { proposalId: string; contact: Contact }) => {
      await server().rpc('accept_proposal', { p_proposal_id: proposalId, ...contactArgs(contact) }).throwOnError();
    },
    onSettled,
  });
}

/** Lo que termina una negociación: sin acuerdo, con el acuerdo cancelado o con el trabajo hecho. */
function useEnding(action: 'end_negotiation' | 'cancel_deal' | 'finish_job') {
  return useMutation({
    mutationFn: async (dealId: string) => {
      await server().rpc(action, { p_negotiation_id: dealId }).throwOnError();
    },
    onSettled,
  });
}

export const useEndDeal = () => useEnding('end_negotiation');
export const useCancelDeal = () => useEnding('cancel_deal');
export const useFinishJob = () => useEnding('finish_job');

export type Outgoing = { id: string; dealId: string; body: string };
const SEND = ['send'];

export function useSendMessage() {
  return useMutation({
    mutationKey: SEND,
    scope: { id: 'send' }, // De a uno, para que lleguen en orden.
    gcTime: Infinity, // Los que fallan quedan a la vista hasta que se vuelvan a mandar.
    mutationFn: async ({ id, dealId, body }: Outgoing) => {
      await server().rpc('send_message', { p_id: id, p_negotiation_id: dealId, p_body: body }).throwOnError();
    },
    onSettled,
  });
}

/** Lo que se escribió y todavía no llegó al servidor. */
export function useOutbox(dealId: string) {
  return useMutationState({
    filters: {
      mutationKey: SEND,
      predicate: ({ state }) => state.status !== 'success' && (state.variables as Outgoing).dealId === dealId,
    },
    select: ({ state }) => ({ ...(state.variables as Outgoing), error: state.error }),
  });
}

function findOutgoing(id: string) {
  const isIt = ({ state }: { state: { variables?: unknown } }) => (state.variables as Outgoing).id === id;
  return queryClient.getMutationCache().find<unknown, Error, Outgoing>({ mutationKey: SEND, predicate: isIt });
}

/** Vuelve a mandar un mensaje que falló. Lleva el mismo `id`, así que si en realidad había llegado no se repite. */
export function resend(id: string) {
  const failed = findOutgoing(id);
  // Si vuelve a fallar, el mensaje lo muestra.
  if (failed?.state.variables) failed.execute(failed.state.variables).catch(() => {});
}

/** Quita de la vista un mensaje que falló. */
export function discard(id: string) {
  const failed = findOutgoing(id);
  if (failed) queryClient.getMutationCache().remove(failed);
}

/** Da por leídos los avisos de una negociación mientras se la está mirando. */
export function useReadNotices(dealId: string) {
  const isOnTop = useIsFocused();
  const isAppInUse = useSyncExternalStore(
    (notify) => focusManager.subscribe(notify),
    () => focusManager.isFocused(),
  );
  // Un mensaje nuevo reutiliza el aviso anterior con otra fecha.
  const unread = useNotices()
    .data?.filter(({ negotiation_id, read_at }) => negotiation_id === dealId && !read_at)
    .map(({ id, created_at }) => id + created_at)
    .join();
  useEffect(() => {
    if (isOnTop && isAppInUse && unread) markNoticesRead(dealId);
  }, [dealId, isOnTop, isAppInUse, unread]);
}
