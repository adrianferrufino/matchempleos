import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { Platform } from 'react-native';

import { useLanguage } from '@/i18n';
import { SessionProvider, useSession } from '@/lib/session';

SplashScreen.preventAutoHideAsync();

/** Pantalla que corresponde a cada situación de la cuenta. */
const homes = {
  signedOut: 'index',
  failed: 'sem-conexao',
  needsProfile: 'cadastro',
  ready: 'perfil/index',
};

function Navigator() {
  const { language } = useLanguage();
  const { status } = useSession().session;

  useEffect(() => {
    // Los lectores de pantalla y el traductor del navegador se guían por este atributo.
    if (Platform.OS === 'web') document.documentElement.lang = language === 'pt' ? 'pt-BR' : 'es';
  }, [language]);

  useEffect(() => {
    if (status !== 'loading') SplashScreen.hide();
  }, [status]);

  // Mientras se averigua quién es, no se saca a nadie de la pantalla que abrió.
  const protect = (allowed: keyof typeof homes) =>
    status === 'loading' ? { guard: true } : { guard: status === allowed, redirectTo: homes[status] };

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Protected {...protect('signedOut')}>
        <Stack.Screen name="index" />
        <Stack.Screen name="entrar" />
        <Stack.Screen name="criar-conta" />
        <Stack.Screen name="recuperar-senha" />
      </Stack.Protected>
      <Stack.Protected {...protect('needsProfile')}>
        <Stack.Screen name="cadastro" />
      </Stack.Protected>
      <Stack.Protected {...protect('ready')}>
        <Stack.Screen name="perfil/index" />
        <Stack.Screen name="perfil/[section]" />
      </Stack.Protected>
      <Stack.Protected {...protect('failed')}>
        <Stack.Screen name="sem-conexao" />
      </Stack.Protected>
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <SessionProvider>
      <StatusBar style="dark" />
      <Navigator />
    </SessionProvider>
  );
}
