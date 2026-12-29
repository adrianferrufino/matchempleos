import './local-storage';

import { useQuery } from '@tanstack/react-query';
import { isRunningInExpoGo } from 'expo';
import Constants from 'expo-constants';
import {
  AndroidImportance,
  clearLastNotificationResponse,
  getExpoPushTokenAsync,
  getPermissionsAsync,
  requestPermissionsAsync,
  setNotificationChannelAsync,
  setNotificationHandler,
  useLastNotificationResponse,
} from 'expo-notifications';
import { router, useGlobalSearchParams, usePathname, type Href } from 'expo-router';
import { useEffect } from 'react';
import { Linking, Platform } from 'react-native';

import { server } from './supabase';
import { withTimeout } from './timeout';

// El número del proyecto en Expo, que va en app.json (ver README). Sin él, o en Expo Go, no hay avisos al teléfono.
const projectId: string | undefined =
  Constants.expoConfig?.extra?.eas?.projectId ?? Constants.easConfig?.projectId;
const canPush = !!projectId && !isRunningInExpoGo();

const STORAGE_KEY = 'pushToken';

/** La pantalla que se está mirando, escrita como la manda el servidor. */
let current = '';

// Con la app a la vista los avisos también se muestran, salvo el de lo que ya se está mirando.
setNotificationHandler({
  handleNotification: async ({ request }) => {
    const show = request.content.data?.path !== current;
    return { shouldShowBanner: show, shouldShowList: show, shouldPlaySound: show, shouldSetBadge: false };
  },
});

/** Android no muestra ningún aviso, ni pregunta si se los permite, hasta que existe el canal por el que llegan. */
async function createChannel() {
  if (Platform.OS !== 'android') return;
  await setNotificationChannelAsync('default', {
    name: 'Avisos',
    importance: AndroidImportance.HIGH,
  });
}

/** Si este teléfono muestra los avisos y, si no, cómo activarlos. Es null si la app no los puede recibir. */
export function usePush() {
  // Se vuelve a mirar al volver a la app, porque se cambia en los ajustes del teléfono.
  const { data } = useQuery({
    queryKey: ['push'],
    enabled: canPush,
    queryFn: getPermissionsAsync,
  });
  if (!data) return null;
  const { granted, canAskAgain } = data;
  const turnOn = async () => {
    if (!canAskAgain) return Linking.openSettings();
    await createChannel();
    await requestPermissionsAsync();
  };
  return { granted, canAskAgain, turnOn };
}

let token: string | undefined; // Se pide a Expo una sola vez mientras la app está abierta.

/** El código de este teléfono, si tiene los avisos activados. */
export async function findPhone() {
  if (!canPush) return undefined;
  const known = localStorage.getItem(STORAGE_KEY) ?? undefined;
  await createChannel();
  const { granted } = await getPermissionsAsync();
  if (granted && !token) {
    try {
      token = (await withTimeout(getExpoPushTokenAsync({ projectId }), 10)).data;
    } catch (error) {
      console.warn('No se pudo pedir el código de este teléfono:', error);
    }
  }
  const found = granted ? (token ?? known) : undefined;
  // Si apagó los avisos en los ajustes o el código cambió, el servidor deja de usar el anterior.
  if (known && known !== found) await forgetPhone();
  if (found) localStorage.setItem(STORAGE_KEY, found);
  return found;
}

/** Este teléfono deja de recibir los avisos de la cuenta. */
export async function forgetPhone() {
  const known = localStorage.getItem(STORAGE_KEY);
  if (!known) return;
  await withTimeout(server().rpc('forget_device', { p_push_token: known }).throwOnError(), 5);
  localStorage.removeItem(STORAGE_KEY);
}

/** Al tocar un aviso del teléfono, abre lo que anuncia. */
export function useOpenedNotice(isReady: boolean) {
  const pathname = usePathname();
  const { id } = useGlobalSearchParams();
  const opened = useLastNotificationResponse();

  useEffect(() => {
    current = id ? `${pathname}?id=${id}` : pathname;
  }, [pathname, id]);

  useEffect(() => {
    if (!opened || !isReady) return;
    clearLastNotificationResponse(); // Para que no se abra de nuevo la próxima vez.
    const path = opened.notification.request.content.data?.path;
    if (path === '/avisos') router.dismissTo(path); // El que resume varios vuelve a las pestañas.
    else if (typeof path === 'string' && path !== current) router.push(path as Href);
  }, [opened, isReady]);
}
