import type { Href } from 'expo-router';
import ChevronRight from 'lucide-react-native/icons/chevron-right';
import type { ComponentType, PropsWithChildren } from 'react';
import { StyleSheet, View } from 'react-native';

import { bento, colors, spacing } from '@/theme';

import { Touchable } from './touchable';

type LinkRowProps = PropsWithChildren<{
  href: Href;
  icon?: ComponentType<{ color: string; size: number }>;
  /** Resalta lo que la persona todavía no vio. */
  unread?: boolean;
}>;

/** Fila de una lista que abre otra pantalla. No es de vidrio: desenfocar decenas de filas sería lento. */
export function LinkRow({ href, icon: Icon, unread, children }: LinkRowProps) {
  return (
    <Touchable href={href} style={[styles.row, unread && styles.unread]}>
      {Icon && (
        <View style={styles.icon}>
          <Icon color={colors.primary} size={24} />
        </View>
      )}
      <View style={styles.content}>{children}</View>
      <ChevronRight color={colors.textMuted} size={20} />
    </Touchable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.m,
    padding: bento.padding,
    borderWidth: 1,
    borderColor: 'transparent',
    borderRadius: bento.radius,
    backgroundColor: colors.sheet,
  },
  unread: { borderColor: colors.primary },
  icon: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: bento.innerRadius,
    backgroundColor: colors.primarySoft,
  },
  content: { flex: 1, gap: 2 },
});
