import { useMutation, useQuery } from '@tanstack/react-query';

import { signOut } from './auth';
import { onSettled } from './jobs';
import { server } from './supabase';

/** Si quiere recibir por correo los avisos que no leyó. */
export function useEmailNotices() {
  return useQuery({
    queryKey: ['email-notices'],
    queryFn: async () =>
      (await server().from('personal_data').select('email_notices').single().throwOnError()).data.email_notices,
  });
}

export function useSetEmailNotices(userId: string) {
  return useMutation({
    mutationFn: async (email_notices: boolean) => {
      await server().from('personal_data').update({ email_notices }).eq('user_id', userId).throwOnError();
    },
    onSettled,
  });
}

/** Borra la cuenta y cierra la sesión, que ya no sirve. */
export function useDeleteAccount() {
  return useMutation({
    mutationFn: async () => {
      await server().rpc('delete_account').throwOnError();
      await signOut();
    },
  });
}
