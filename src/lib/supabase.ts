import './crypto';
import './local-storage';

import { createClient } from '@supabase/supabase-js';
import { AppState, Platform } from 'react-native';

import type { Database } from './database.types';

const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const publishableKey = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

/** Si la cuenta se suspendió o se borró, el servidor rechaza todo aunque la sesión no haya vencido: aquí se cierra. */
const request: typeof fetch = async (input, init) => {
  const response = await fetch(input, init);
  if (response.status === 401) {
    const problem = await response.clone().json().catch(() => null);
    if (problem?.code === 'PT401') supabase?.auth.signOut({ scope: 'local' });
  }
  return response;
};

/** Es null mientras no exista .env.local, para que la app abra también sin servidor. */
export const supabase =
  url && publishableKey
    ? createClient<Database>(url, publishableKey, {
        auth: {
          // En la web Supabase ya usa el almacenamiento del navegador; en el teléfono hay que dárselo.
          storage: Platform.OS === 'web' ? undefined : localStorage,
          // El enlace del correo solo sirve en el dispositivo que lo pidió, así que nadie puede usar uno ajeno.
          flowType: 'pkce',
          // Lo abre `useEmailLink`, igual en la web que en el teléfono.
          detectSessionInUrl: false,
        },
        global: { fetch: request },
      })
    : null;

/** Para lo que solo se usa con la cuenta abierta: ahí siempre hay servidor. */
export function server() {
  if (!supabase) throw new Error('Falta .env.local');
  return supabase;
}

if (supabase && Platform.OS !== 'web') {
  const { auth } = supabase;
  AppState.addEventListener('change', (state) => {
    if (state === 'active') auth.startAutoRefresh();
    else auth.stopAutoRefresh();
  });
}
