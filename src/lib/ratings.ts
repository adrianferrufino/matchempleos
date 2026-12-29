import { useMutation, useQuery } from '@tanstack/react-query';

import type { Database } from './database.types';
import { onSettled, usePages } from './jobs';
import { server } from './supabase';

type Schema = Database['public'];
/** Lo que se sabe de alguien por sus trabajos anteriores. */
export type Reputation = Schema['CompositeTypes']['reputation'];
/** El servidor no dice quién la escribió. */
export type Rating = Pick<Schema['Tables']['ratings']['Row'], 'id' | 'subject_id' | 'stars' | 'comment' | 'published_at'>;

export const stars = [1, 2, 3, 4, 5] as const;
export type Stars = (typeof stars)[number];
export const MAX_COMMENT = 500; // Igual que en la tabla `ratings`.
const RATING = 'id, subject_id, stars, comment, published_at';

export function useReputation(userId: string) {
  return useQuery({
    queryKey: ['reputation', userId],
    queryFn: async () => {
      const { data } = await server()
        .from('reputations')
        .select('reputation')
        .eq('user_id', userId)
        .maybeSingle()
        .throwOnError();
      return data?.reputation ?? null;
    },
  });
}

/** Lo que opinaron de alguien, de lo último a lo primero. */
export function useRatings(userId: string) {
  return usePages<Rating>(['ratings', userId], (from, to) =>
    server()
      .from('ratings')
      .select(RATING)
      .eq('subject_id', userId)
      .lte('published_at', new Date().toISOString()) // Lo que uno mismo escribió se ve antes de publicarse.
      .order('published_at', { ascending: false })
      .order('id')
      .range(from, to)
      .throwOnError(),
  );
}

/** Las calificaciones de un acuerdo que ya se pueden ver: la propia siempre, y la otra cuando se publica. */
export function useDealRatings(dealId: string) {
  return useQuery({
    queryKey: ['ratings', 'deal', dealId],
    queryFn: async () =>
      (await server().from('ratings').select(RATING).eq('negotiation_id', dealId).order('created_at').throwOnError())
        .data,
  });
}

export function useRate() {
  return useMutation({
    mutationFn: async (rating: { id: string; dealId: string; stars: Stars; comment: string }) => {
      await server()
        .rpc('rate', {
          p_id: rating.id,
          p_negotiation_id: rating.dealId,
          p_stars: rating.stars,
          p_comment: rating.comment,
        })
        .throwOnError();
    },
    onSettled,
  });
}
