import {
  isAuthPKCECodeVerifierMissingError,
  isAuthRetryableFetchError,
  type AuthError,
} from '@supabase/supabase-js';
import { createURL } from 'expo-linking';
import { useLocalSearchParams } from 'expo-router';
import { useEffect, useState, useSyncExternalStore } from 'react';

import type { Translations } from '@/i18n/pt';

import { forgetPhone } from './push';
import { supabase } from './supabase';

/** Cada problema tiene su texto en `problems`, dentro de los idiomas. */
export type Problem = keyof Translations['problems'];

const problemByCode: Record<string, Problem> = {
  email_address_invalid: 'invalidEmail',
  weak_password: 'weakPassword',
  same_password: 'samePassword',
  invalid_credentials: 'wrongPassword',
  user_banned: 'suspended',
  email_not_confirmed: 'notConfirmed',
  over_email_send_rate_limit: 'tooManyAttempts',
  over_request_rate_limit: 'tooManyAttempts',
  otp_expired: 'expiredLink',
};

function toProblem(error: AuthError | null): Problem | null {
  if (!error) return null;
  if (isAuthRetryableFetchError(error)) return 'offline';
  if (isAuthPKCECodeVerifierMissingError(error)) return 'otherDevice';
  const problem = problemByCode[error.code ?? ''];
  if (!problem) console.warn(`Supabase Auth respondió ${error.code}: ${error.message}`);
  return problem ?? 'unknown';
}

export async function signUp(email: string, password: string) {
  if (!supabase) return 'notConfigured';
  const options = { emailRedirectTo: createURL('/entrar') };
  return toProblem((await supabase.auth.signUp({ email, password, options })).error);
}

export async function resendConfirmation(email: string) {
  if (!supabase) return 'notConfigured';
  const options = { emailRedirectTo: createURL('/entrar') };
  return toProblem((await supabase.auth.resend({ type: 'signup', email, options })).error);
}

export async function signIn(email: string, password: string) {
  if (!supabase) return 'notConfigured';
  return toProblem((await supabase.auth.signInWithPassword({ email, password })).error);
}

export async function sendRecovery(email: string) {
  if (!supabase) return 'notConfigured';
  const redirectTo = createURL('/nova-senha');
  return toProblem((await supabase.auth.resetPasswordForEmail(email, { redirectTo })).error);
}

export async function changePassword(password: string) {
  if (!supabase) return 'notConfigured';
  return toProblem((await supabase.auth.updateUser({ password })).error);
}

/** Cierra la sesión solo en este dispositivo, que deja de recibir sus avisos. */
export async function signOut() {
  await forgetPhone().catch(() => {}); // Sin conexión también se puede salir.
  await supabase?.auth.signOut({ scope: 'local' });
}

const openedLinks = new Map<string, Promise<Problem | null>>();

/** Cada enlace sirve una sola vez: si la pantalla se monta dos veces, las dos esperan el mismo resultado. */
function openLink(code: string, flowId?: string) {
  const opened = openedLinks.get(code);
  if (opened) return opened;
  const opening = supabase
    ? supabase.auth.exchangeCodeForSession(code, { flowId }).then(({ error }) => toProblem(error))
    : Promise.resolve<Problem>('notConfigured');
  openedLinks.set(code, opening);
  return opening;
}

const noChanges = () => () => {};

/** Abre la sesión si se llegó a la pantalla desde el enlace de un correo. */
export function useEmailLink(): { opening: boolean; problem: Problem | null } {
  const {
    code,
    sb_flow_id: flowId,
    error_code: errorCode,
  } = useLocalSearchParams<{ code?: string; sb_flow_id?: string; error_code?: string }>();
  const [result, setResult] = useState<{ code: string; problem: Problem | null }>();
  // La página web se genera sin conocer el enlace: la primera vez hay que mostrar lo mismo que ella.
  const hydrated = useSyncExternalStore(noChanges, () => true, () => false);

  useEffect(() => {
    if (!code) return;
    let active = true;
    openLink(code, flowId).then((problem) => {
      if (active) setResult({ code, problem });
    });
    return () => {
      active = false;
    };
  }, [code, flowId]);

  if (!hydrated) return { opening: false, problem: null };
  if (errorCode) return { opening: false, problem: problemByCode[errorCode] ?? 'unknown' };
  if (!code) return { opening: false, problem: null };
  return result?.code === code ? { opening: false, problem: result.problem } : { opening: true, problem: null };
}
