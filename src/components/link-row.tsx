import type { Href } from 'expo-router';
import ChevronRight from 'lucide-react-native/icons/chevron-right';
import type { ComponentType, PropsWithChildren } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { useLanguage } from '@/i18n';
import { bento, colors, spacing, text } from '@/theme';

import { useJobTexts } from './job/texts';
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
      <View style={styles.main}>
        {Icon && (
          <View style={styles.icon}>
            <Icon color={colors.primary} size={24} />
          </View>
        )}
        <View style={styles.content}>{children}</View>
      </View>
      <ChevronRight color={colors.textMuted} size={20} />
    </Touchable>
  );
}

/** Cuándo pasó algo, y si la persona todavía no lo vio. */
export function Moment({ instant, unread }: { instant: string; unread: boolean }) {
  const { t } = useLanguage();
  return (
    <Text style={text.small}>
      {unread && <Text style={styles.new}>{t('notices.unread')} · </Text>}
      {useJobTexts().moment(instant)}
    </Text>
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
  new: { color: colors.primary, fontWeight: '700' },
  icon: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: bento.innerRadius,
    backgroundColor: colors.primarySoft,
  },
  // Si no hay ancho para los dos, el texto pasa debajo del ícono.
  main: { flex: 1, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: spacing.m },
  content: { flexGrow: 1, flexShrink: 1, flexBasis: 140, gap: 2 },
});
