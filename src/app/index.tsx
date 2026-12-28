import Constants from 'expo-constants';
import type { Metadata } from 'expo-router/server';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { setLanguage, useLanguage } from '@/i18n';
import { pt } from '@/i18n/pt';
import { useServerStatus, type ServerStatus } from '@/lib/use-server-status';
import { colors, spacing } from '@/theme';

// El nombre es provisional y vive solo en app.json.
const appName = Constants.expoConfig?.name ?? '';

const statusColors: Record<ServerStatus, string> = {
  checking: colors.textMuted,
  connected: colors.primary,
  failed: colors.danger,
  notConfigured: colors.warning,
};

export function generateMetadata(): Metadata {
  return { title: appName, description: pt.home.tagline };
}

export default function HomeScreen() {
  const { language, t } = useLanguage();
  const status = useServerStatus();

  return (
    <SafeAreaView style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text role="heading" style={styles.title}>
          {appName}
        </Text>
        <Text style={styles.tagline}>{t('home.tagline')}</Text>
        <Text style={styles.note}>{t('home.stage')}</Text>

        <Pressable
          role="button"
          onPress={() => setLanguage(language === 'pt' ? 'es' : 'pt')}
          style={({ pressed }) => [styles.button, pressed && styles.buttonPressed]}
        >
          <Text style={styles.buttonText}>{t('home.switchLanguage')}</Text>
        </Pressable>

        <View style={styles.status}>
          <View style={[styles.dot, { backgroundColor: statusColors[status] }]} />
          <Text style={styles.note}>{t(`server.${status}`)}</Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: {
    flexGrow: 1,
    justifyContent: 'center',
    alignSelf: 'center',
    width: '100%',
    maxWidth: 480,
    padding: spacing.l,
    gap: spacing.m,
  },
  title: { color: colors.text, fontSize: 36, fontWeight: '700' },
  tagline: { color: colors.text, fontSize: 20, lineHeight: 28 },
  note: { flexShrink: 1, color: colors.textMuted, fontSize: 16, lineHeight: 24 },
  button: {
    minHeight: 48,
    marginTop: spacing.s,
    paddingHorizontal: spacing.l,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    backgroundColor: colors.primary,
  },
  buttonPressed: { opacity: 0.8 },
  buttonText: { color: colors.onPrimary, fontSize: 16, fontWeight: '600' },
  status: { flexDirection: 'row', alignItems: 'center', gap: spacing.s },
  dot: { width: 10, height: 10, borderRadius: 5 },
});
