import { router, type Href } from 'expo-router';
import ArrowLeft from 'lucide-react-native/icons/arrow-left';
import Languages from 'lucide-react-native/icons/languages';
import LogOut from 'lucide-react-native/icons/log-out';
import type { ComponentType, PropsWithChildren } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { setLanguage, useLanguage } from '@/i18n';
import { signOut } from '@/lib/auth';
import { colors, spacing } from '@/theme';

import { Touchable } from './touchable';

export function TopBar({ children }: PropsWithChildren) {
  return <View style={styles.bar}>{children}</View>;
}

/** Vuelve a la pantalla anterior o, si se entró directo por un enlace, a la indicada. */
export function goBack(fallback: Href = '/') {
  if (router.canGoBack()) router.back();
  else router.replace(fallback);
}

export function BackButton() {
  const { t } = useLanguage();
  return (
    <Touchable
      aria-label={t('common.back')}
      onPress={() => goBack()}
      style={styles.back}
    >
      <ArrowLeft color={colors.text} size={24} />
    </Touchable>
  );
}

type BarButtonProps = { icon: ComponentType<{ color: string; size: number }>; label: string; onPress: () => void };

function BarButton({ icon: Icon, label, onPress }: BarButtonProps) {
  return (
    <Touchable onPress={onPress} style={styles.button}>
      <Icon color={colors.primaryDark} size={18} />
      <Text style={styles.label}>{label}</Text>
    </Touchable>
  );
}

export function SignOutButton() {
  const { t } = useLanguage();
  return <BarButton icon={LogOut} label={t('auth.signOut')} onPress={signOut} />;
}

export function LanguageButton() {
  const { language, t } = useLanguage();
  return (
    <BarButton
      icon={Languages}
      label={t('common.switchLanguage')}
      onPress={() => setLanguage(language === 'pt' ? 'es' : 'pt')}
    />
  );
}

const styles = StyleSheet.create({
  bar: {
    minHeight: 48,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    columnGap: spacing.s,
  },
  back: { width: 48, height: 48, marginLeft: -12, alignItems: 'center', justifyContent: 'center' },
  button: { minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  label: { color: colors.primaryDark, fontSize: 14, lineHeight: 20, fontWeight: '600' },
});
