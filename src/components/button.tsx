import { ActivityIndicator, StyleSheet, Text } from 'react-native';

import { colors, spacing } from '@/theme';

import { Touchable, type TouchableProps } from './touchable';

type ButtonProps = Pick<TouchableProps, 'href' | 'onPress' | 'aria-label'> & {
  label: string;
  /** "main" para la acción principal y "plain" para las demás. "light" y "ghost" son para el mosaico en color. */
  kind?: keyof typeof labelColors;
  busy?: boolean;
};

export function Button({ label, kind = 'main', busy, onPress, ...action }: ButtonProps) {
  // Mientras trabaja ignora los toques, pero no usa `disabled`: en la web perdería el foco del teclado.
  return (
    <Touchable
      aria-disabled={busy}
      aria-busy={busy}
      onPress={busy ? undefined : onPress}
      style={[styles.button, styles[kind]]}
      {...action}
    >
      <Text style={[styles.label, { color: labelColors[kind] }]}>{label}</Text>
      {busy && <ActivityIndicator size="small" color={labelColors[kind]} />}
    </Touchable>
  );
}

const labelColors = {
  main: colors.onPrimary,
  plain: colors.primaryDark,
  light: colors.primaryDark,
  ghost: colors.onPrimary,
};

const styles = StyleSheet.create({
  button: {
    minHeight: 48,
    maxWidth: '100%',
    flexDirection: 'row',
    gap: spacing.s,
    paddingHorizontal: spacing.m,
    paddingVertical: spacing.s,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 14,
  },
  main: { backgroundColor: colors.primary },
  plain: { backgroundColor: colors.primarySoft },
  light: { backgroundColor: colors.surface },
  ghost: { borderWidth: 1, borderColor: colors.onPrimaryMuted },
  label: { flexShrink: 1, fontSize: 16, lineHeight: 22, fontWeight: '700', textAlign: 'center' },
});
