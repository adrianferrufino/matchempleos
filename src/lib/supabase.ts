import './local-storage';

import { createClient } from '@supabase/supabase-js';
import { Platform } from 'react-native';

const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const publishableKey = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

/** Es null mientras no exista .env.local, para que la app abra también sin servidor. */
export const supabase =
  url && publishableKey
    ? createClient(url, publishableKey, {
        auth: {
          // En la web Supabase ya usa el almacenamiento del navegador; en el teléfono hay que dárselo.
          storage: Platform.OS === 'web' ? undefined : localStorage,
          detectSessionInUrl: false,
        },
      })
    : null;
