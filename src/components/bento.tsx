import { BlurView } from 'expo-blur';
import { Children, type PropsWithChildren } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';

import { useSolidSurfaces } from '@/lib/use-solid-surfaces';
import { bento, colors } from '@/theme';

import { useBackdrop } from './screen';
import { Touchable, type TouchableProps } from './touchable';

/** Vidrio esmerilado: desenfoca el fondo y lo aclara para que el texto se lea siempre. */
function Glass() {
  const solid = useSolidSurfaces();
  const backdrop = useBackdrop();
  if (solid) return <View style={[styles.behind, styles.solid]} />;
  return (
    <BlurView
      intensity={90}
      tint="light"
      blurTarget={backdrop}
      // En Android 11 o anterior el desenfoque es lento: ahí queda solo el fondo aclarado.
      blurMethod="dimezisBlurViewSdk31Plus"
      style={[styles.behind, styles.glass]}
    />
  );
}

/** Grilla de mitades: en el teléfono van una debajo de otra; en pantallas anchas, de a dos. */
export function Bento({ children }: PropsWithChildren) {
  return <View style={styles.bento}>{children}</View>;
}

/** Dos unidades de ancho. */
export function Half({ children }: PropsWithChildren) {
  return <View style={styles.half}>{children}</View>;
}

const MIN_UNIT_WIDTH = 130;

/**
 * Fila de mosaicos de una unidad de ancho. Un fragmento con varios los apila en la misma unidad.
 * Si la persona usa letra grande y no caben, pasan a una sola columna.
 */
export function Row({ children }: PropsWithChildren) {
  const { fontScale } = useWindowDimensions();
  return (
    <View style={styles.row}>
      {Children.map(children, (child) => (
        <View style={[styles.unit, { flexBasis: MIN_UNIT_WIDTH * fontScale }]}>{child}</View>
      ))}
    </View>
  );
}

type TileProps = PropsWithChildren<
  Pick<TouchableProps, 'href' | 'onPress' | 'style'> & {
    /** Alto en filas. */
    rows?: 1 | 2;
    /** Solo el mosaico principal va en color; el resto es vidrio. */
    main?: boolean;
  }
>;

export function Tile({ rows = 1, main, href, onPress, style, children }: TileProps) {
  const shape = [styles.tile, rows === 2 && styles.tall, main ? styles.main : styles.edge, style];
  const content = (
    <>
      {!main && <Glass />}
      {children}
    </>
  );
  if (!href && !onPress) return <View style={shape}>{content}</View>;
  return (
    <Touchable href={href} onPress={onPress} style={shape}>
      {content}
    </Touchable>
  );
}

const styles = StyleSheet.create({
  bento: { flexDirection: 'row', flexWrap: 'wrap', gap: bento.gap },
  half: { flexGrow: 1, flexBasis: 320, maxWidth: '100%', gap: bento.gap },
  row: { flexGrow: 1, flexDirection: 'row', flexWrap: 'wrap', alignContent: 'stretch', gap: bento.gap },
  // Sin relleno propio, para que todas las unidades midan lo mismo.
  unit: { flexGrow: 1, flexShrink: 1, gap: bento.gap },
  tile: {
    flexGrow: 1,
    minHeight: bento.row,
    padding: bento.padding,
    justifyContent: 'space-between',
    borderRadius: bento.radius,
    overflow: 'hidden',
  },
  tall: { minHeight: bento.row * 2 + bento.gap },
  main: { backgroundColor: colors.primary },
  edge: { borderWidth: 1, borderColor: 'rgba(255, 255, 255, 0.9)' },
  // Sin el orden negativo, en la web taparía los íconos.
  behind: { ...StyleSheet.absoluteFill, zIndex: -1 },
  glass: { borderRadius: bento.radius, overflow: 'hidden' },
  solid: { backgroundColor: colors.surface },
});
