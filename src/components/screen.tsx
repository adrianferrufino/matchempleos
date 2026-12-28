import { BlurTargetView } from 'expo-blur';
import { useFocusEffect } from 'expo-router';
import {
  createContext,
  use,
  useCallback,
  useRef,
  type ComponentRef,
  type PropsWithChildren,
  type ReactNode,
  type RefObject,
} from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useLanguage } from '@/i18n';
import { bento, colors, spacing } from '@/theme';

import { Backdrop } from './mosaic';

type ViewRef = ComponentRef<typeof View>;

const BackdropContext = createContext<RefObject<ViewRef | null> | undefined>(undefined);

/** El fondo que Android tiene que desenfocar detrás del vidrio. */
export const useBackdrop = () => use(BackdropContext);

type ScreenProps = PropsWithChildren<{
  /** Título de la pestaña del navegador. El de `generateMetadata` solo vale al abrir la página. */
  title?: string;
  /** Queda siempre visible debajo del contenido. */
  footer?: ReactNode;
  /** Los formularios se leen mejor en una columna angosta. */
  narrow?: boolean;
}>;

export function Screen({ children, title, footer, narrow }: ScreenProps) {
  const backdrop = useRef<ViewRef>(null);
  const width = narrow ? styles.narrow : styles.wide;

  useFocusEffect(
    useCallback(() => {
      if (Platform.OS === 'web' && title) document.title = title;
    }, [title]),
  );

  return (
    <View style={styles.screen}>
      <BlurTargetView ref={backdrop} style={StyleSheet.absoluteFill}>
        <Backdrop />
      </BlurTargetView>
      <BackdropContext value={backdrop}>
        <SafeAreaView style={styles.fill}>
          <KeyboardAvoidingView behavior="padding" style={styles.fill}>
            <ScrollView contentContainerStyle={[styles.content, width]} keyboardShouldPersistTaps="handled">
              {children}
            </ScrollView>
            {footer && <View style={[styles.footer, width]}>{footer}</View>}
          </KeyboardAvoidingView>
        </SafeAreaView>
      </BackdropContext>
    </View>
  );
}

export function LoadingScreen({ label }: { label?: string }) {
  const { t } = useLanguage();
  return (
    <Screen>
      <ActivityIndicator aria-label={label ?? t('common.loading')} color={colors.primary} style={styles.loading} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  fill: { flex: 1 },
  content: { flexGrow: 1, alignSelf: 'center', width: '100%', padding: spacing.m, gap: bento.gap },
  footer: { alignSelf: 'center', width: '100%', paddingHorizontal: spacing.m, paddingVertical: spacing.s },
  wide: { maxWidth: 960 },
  narrow: { maxWidth: 560 },
  loading: { flex: 1 },
});
