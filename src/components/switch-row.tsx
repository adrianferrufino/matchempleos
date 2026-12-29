import { Platform, StyleSheet, Text, View } from 'react-native';

import { bento, colors, spacing, text } from '@/theme';

import { selectedState } from './choice';
import { Touchable } from './touchable';

const HEIGHT = 28;
const THUMB = 20;

type SwitchRowProps = { label: string; detail?: string; value: boolean; onChange: (value: boolean) => void };

/** Algo que se prende o se apaga. Toda la fila se puede tocar. */
export function SwitchRow({ label, detail, value, onChange }: SwitchRowProps) {
  // En la web, react-native-web no deja usar la barra espaciadora con `role="switch"`.
  const state = Platform.OS === 'web' ? selectedState(value) : ({ role: 'switch', 'aria-checked': value } as const);
  return (
    <Touchable {...state} onPress={() => onChange(!value)} style={styles.row}>
      <View style={styles.texts}>
        <Text style={text.heading}>{label}</Text>
        {!!detail && <Text style={text.small}>{detail}</Text>}
      </View>
      <View style={[styles.track, value && styles.on]}>
        <View style={[styles.thumb, value && styles.thumbOn]} />
      </View>
    </Touchable>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: 48,
    flexDirection: 'row',
    flexWrap: 'wrap', // Si no hay ancho para los dos, el interruptor pasa debajo del texto.
    alignItems: 'center',
    gap: spacing.m,
    borderRadius: bento.innerRadius,
  },
  texts: { flexGrow: 1, flexShrink: 1, flexBasis: 160, gap: 2 },
  track: {
    width: 48,
    height: HEIGHT,
    padding: (HEIGHT - THUMB) / 2 - 2,
    borderWidth: 2,
    borderColor: colors.textMuted,
    borderRadius: HEIGHT / 2,
    backgroundColor: colors.surface,
  },
  on: { alignItems: 'flex-end', borderColor: colors.primary, backgroundColor: colors.primary },
  thumb: { width: THUMB, height: THUMB, borderRadius: THUMB / 2, backgroundColor: colors.textMuted },
  thumbOn: { backgroundColor: colors.onPrimary },
});
