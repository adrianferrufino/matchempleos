import type { ComponentType } from 'react';
import { StyleSheet, Text } from 'react-native';

import { colors, spacing } from '@/theme';

import { Touchable, type TouchableProps } from './touchable';

type IconLinkProps = Pick<TouchableProps, 'href' | 'onPress'> & {
  icon: ComponentType<{ color: string; size: number }>;
  label: string;
  /** Donde no hay lugar para el texto, que igual leen los lectores de pantalla. */
  iconOnly?: boolean;
};

/** Acción secundaria: un ícono y pocas palabras. */
export function IconLink({ icon: Icon, label, iconOnly, ...action }: IconLinkProps) {
  return (
    <Touchable aria-label={iconOnly ? label : undefined} style={[styles.link, iconOnly && styles.iconOnly]} {...action}>
      <Icon color={colors.primaryDark} size={iconOnly ? 22 : 18} />
      {!iconOnly && <Text style={styles.label}>{label}</Text>}
    </Touchable>
  );
}

const styles = StyleSheet.create({
  link: { minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  iconOnly: { width: 48, justifyContent: 'center' },
  label: { flexShrink: 1, color: colors.primaryDark, fontSize: 14, lineHeight: 20, fontWeight: '600' },
});
