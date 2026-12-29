import { focusManager } from '@tanstack/react-query';
import { useEffect } from 'react';

import { useLanguage, type Language } from '@/i18n';

import { findPhone } from './push';
import { server } from './supabase';

/** Le dice al servidor que la app está en uso, en qué idioma y, si tiene los avisos activados, en qué teléfono. */
export async function checkIn(language: Language) {
  const p_push_token = await findPhone();
  await server().rpc('check_in', { p_language: language, p_push_token }).throwOnError();
}

/** Lo hace al abrir la app, al volver a ella y al cambiar de idioma. */
export function useCheckIn(userId: string | null) {
  const { language } = useLanguage();
  useEffect(() => {
    if (!userId) return;
    const send = () => {
      if (!focusManager.isFocused()) return;
      checkIn(language).catch((error) => console.warn('No se pudo registrar el uso de la app:', error));
    };
    send();
    return focusManager.subscribe(send);
  }, [userId, language]);
}
