import { useEffect, useState } from 'react';

import { supabase } from './supabase';

export type ServerStatus = 'checking' | 'connected' | 'failed' | 'notConfigured';

export function useServerStatus(): ServerStatus {
  const [status, setStatus] = useState<ServerStatus>(supabase ? 'checking' : 'notConfigured');

  useEffect(() => {
    if (!supabase) return;
    let active = true;
    supabase.rpc('ping').then(({ error }) => {
      if (error) console.warn(`Supabase no respondió a ping: ${error.message}`);
      if (active) setStatus(error ? 'failed' : 'connected');
    });
    return () => {
      active = false;
    };
  }, []);

  return status;
}
