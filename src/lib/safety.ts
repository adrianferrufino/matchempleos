import { useMutation, useQuery } from '@tanstack/react-query';

import { Constants, type Database } from './database.types';
import { onSettled } from './jobs';
import { server } from './supabase';

type Enums = Database['public']['Enums'];
/** Qué se denuncia: un trabajo, un profesional, una conversación o una calificación. */
export type ReportTarget = Enums['report_target'];
export type ReportReason = Enums['report_reason'];

export const { report_reason: reportReasons } = Constants.public.Enums;
export const MAX_REPORT_DETAILS = 1000; // Igual que en la tabla `reports`.

type Report = {
  id: string;
  target: ReportTarget;
  targetId: string;
  /** null: solo bloquear. */
  reason: ReportReason | null;
  details: string;
  /** null: solo denunciar. */
  blockedId: string | null;
};

/** Denuncia algo, bloquea a la persona o las dos cosas. */
export function useReport() {
  return useMutation({
    mutationFn: async ({ id, target, targetId, reason, details, blockedId }: Report) => {
      // Primero la denuncia: después del bloqueo, lo denunciado puede dejar de verse.
      if (reason) {
        await server()
          .rpc('report', { p_id: id, p_target: target, p_target_id: targetId, p_reason: reason, p_details: details })
          .throwOnError();
      }
      if (blockedId) await server().rpc('block', { p_user_id: blockedId }).throwOnError();
    },
    onSettled,
  });
}

export function useBlockedPeople() {
  return useQuery({
    queryKey: ['blocked'],
    queryFn: async () => (await server().rpc('blocked_people').throwOnError()).data,
  });
}

export function useUnblock() {
  return useMutation({
    mutationFn: async (userId: string) => {
      await server().rpc('unblock', { p_user_id: userId }).throwOnError();
    },
    onSettled,
  });
}
