import { QueryClientProvider } from '@tanstack/react-query';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { Platform } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { useLanguage } from '@/i18n';
import { useCheckIn } from '@/lib/check-in';
import { useLiveUpdates } from '@/lib/jobs';
import { useOpenedNotice } from '@/lib/push';
import { queryClient } from '@/lib/query';
import { SessionProvider, useSession } from '@/lib/session';

SplashScreen.preventAutoHideAsync();

/** Pantalla que corresponde a cada situación de la cuenta. */
const homes = {
  signedOut: 'index',
  failed: 'sem-conexao',
  needsProfile: 'cadastro',
  ready: '(abas)',
};

function Navigator() {
  const { language } = useLanguage();
  const { session } = useSession();
  const { status } = session;
  const userId = session.status === 'ready' ? session.userId : null;
  useLiveUpdates(userId);
  useCheckIn(userId);
  useOpenedNotice(!!userId);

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
        <Stack.Screen name="(abas)" />
        <Stack.Screen name="perfil/[section]" />
        <Stack.Screen name="perfil/telefone" />
        <Stack.Screen name="trabalho" />
        <Stack.Screen name="revisao" />
        <Stack.Screen name="profissional" />
        <Stack.Screen name="publicar" />
        <Stack.Screen name="negociacao" />
        <Stack.Screen name="condicoes" />
        <Stack.Screen name="proposta" />
        <Stack.Screen name="avaliar" />
        <Stack.Screen name="avaliacoes" />
        <Stack.Screen name="conta" />
        <Stack.Screen name="bloqueados" />
        <Stack.Screen name="denunciar" />
      </Stack.Protected>
      <Stack.Protected {...protect('failed')}>
        <Stack.Screen name="sem-conexao" />
      </Stack.Protected>
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <GestureHandlerRootView>
      <QueryClientProvider client={queryClient}>
        <SessionProvider>
          <StatusBar style="dark" />
          <Navigator />
        </SessionProvider>
      </QueryClientProvider>
    </GestureHandlerRootView>
  );
}
