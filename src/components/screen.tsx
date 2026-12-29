import { BlurTargetView } from 'expo-blur';
import { useFocusEffect } from 'expo-router';
import {
  createContext,
  use,
  useCallback,
  useRef,
  type ComponentProps,
  type ComponentRef,
  type PropsWithChildren,
  type ReactNode,
  type RefObject,
} from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { bento, colors, spacing } from '@/theme';

import { Backdrop } from './mosaic';
import { Loading } from './query-view';

type ViewRef = ComponentRef<typeof View>;

const BackdropContext = createContext<RefObject<ViewRef | null> | undefined>(undefined);

/** El fondo que Android tiene que desenfocar detrás del vidrio. */
export const useBackdrop = () => use(BackdropContext);

const WIDE = 720;

export const useIsWide = () => useWindowDimensions().width >= WIDE;

type ScreenProps = PropsWithChildren<{
  /** Título de la pestaña del navegador. El de `generateMetadata` solo vale al abrir la página. */
  title?: string;
  /** Queda siempre visible encima del contenido. */
  header?: ReactNode;
  /** Queda siempre visible debajo del contenido. */
  footer?: ReactNode;
  /** Los formularios y las listas se leen mejor en una columna angosta. */
  narrow?: boolean;
  /** La barra de pestañas. */
  bar?: ReactNode;
  /** Para controlar el desplazamiento del contenido. */
  scroll?: ComponentProps<typeof ScrollView>;
}>;

export function Screen({ children, title, header, footer, narrow, bar, scroll }: ScreenProps) {
  const backdrop = useRef<ViewRef>(null);
  const width = narrow ? styles.narrow : styles.wide;
  const isWide = useIsWide();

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
          {bar && isWide && <View style={[styles.fixed, styles.wide]}>{bar}</View>}
          {header && <View style={[styles.fixed, width]}>{header}</View>}
          <KeyboardAvoidingView behavior="padding" style={styles.fill}>
            <ScrollView contentContainerStyle={[styles.content, width]} keyboardShouldPersistTaps="handled" {...scroll}>
              {children}
            </ScrollView>
            {footer && <View style={[styles.fixed, width]}>{footer}</View>}
          </KeyboardAvoidingView>
          {bar && !isWide && <View style={styles.fixed}>{bar}</View>}
        </SafeAreaView>
      </BackdropContext>
    </View>
  );
}

export function LoadingScreen({ label }: { label?: string }) {
  return (
    <Screen>
      <Loading label={label} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  fill: { flex: 1 },
  content: { flexGrow: 1, alignSelf: 'center', width: '100%', padding: spacing.m, gap: bento.gap },
  fixed: { alignSelf: 'center', width: '100%', paddingHorizontal: spacing.m, paddingVertical: spacing.s },
  wide: { maxWidth: 960 },
  narrow: { maxWidth: 560 },
});
