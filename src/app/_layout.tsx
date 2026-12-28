import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { Platform } from 'react-native';

import { useLanguage } from '@/i18n';

export default function RootLayout() {
  const { language } = useLanguage();

  useEffect(() => {
    // Los lectores de pantalla y el traductor del navegador se guían por este atributo.
    if (Platform.OS === 'web') document.documentElement.lang = language === 'pt' ? 'pt-BR' : 'es';
  }, [language]);

  return (
    <>
      <StatusBar style="dark" />
      <Stack screenOptions={{ headerShown: false }} />
    </>
  );
}
