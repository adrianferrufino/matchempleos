import { usePathname } from 'expo-router';
import Bell from 'lucide-react-native/icons/bell';
import Briefcase from 'lucide-react-native/icons/briefcase';
import User from 'lucide-react-native/icons/user';
import { Platform, StyleSheet, Text, View } from 'react-native';

import { useLanguage } from '@/i18n';
import { useNotices } from '@/lib/jobs';
import { bento, colors, spacing } from '@/theme';

import { Glass } from './bento';
import { useIsWide } from './screen';
import { Touchable } from './touchable';

const tabs = [
  { href: '/trabalhos', icon: Briefcase, label: 'tabs.jobs' },
  { href: '/avisos', icon: Bell, label: 'tabs.notices' },
  { href: '/perfil', icon: User, label: 'tabs.profile' },
] as const;

const currentState = Platform.OS === 'web' ? { 'aria-current': 'page' } : { 'aria-selected': true };

/** Las tres partes de la app: abajo en el teléfono y arriba en pantallas anchas. */
export function TabBar() {
  const { t } = useLanguage();
  const pathname = usePathname();
  const isWide = useIsWide();
  const unread = useNotices().data?.filter(({ read_at }) => !read_at).length ?? 0;

  return (
    <View role="navigation" style={styles.bar}>
      <Glass />
      {tabs.map(({ href, icon: Icon, label }) => {
        const current = pathname === href;
        const color = current ? colors.primaryDark : colors.textMuted;
        const badge = href === '/avisos' && unread > 0;
        return (
          <Touchable
            key={href}
            href={href}
            aria-label={badge ? t('tabs.unread', { count: unread }) : t(label)}
            {...(current && currentState)}
            style={[styles.tab, isWide && styles.wide, current && styles.current]}
          >
            <View>
              <Icon color={color} size={22} />
              {badge && (
                <View style={styles.badge}>
                  <Text style={styles.count} maxFontSizeMultiplier={1.3}>
                    {unread > 9 ? '9+' : unread}
                  </Text>
                </View>
              )}
            </View>
            <Text style={[styles.label, { color }]} maxFontSizeMultiplier={1.6}>
              {t(label)}
            </Text>
          </Touchable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    gap: spacing.xs,
    padding: spacing.xs,
    borderWidth: 1,
    borderColor: colors.glassEdge,
    borderRadius: bento.radius,
    overflow: 'hidden',
  },
  tab: {
    flex: 1,
    minHeight: 52,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    borderRadius: bento.radius - spacing.xs,
  },
  wide: { minHeight: 48, flexDirection: 'row', gap: spacing.m }, // Que el número de avisos no toque la palabra.
  current: { backgroundColor: colors.surface },
  label: { fontSize: 13, lineHeight: 18, fontWeight: '700' },
  badge: {
    position: 'absolute',
    top: -6,
    left: 12,
    minWidth: 18,
    height: 18,
    paddingHorizontal: spacing.xs,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 9,
    backgroundColor: colors.danger,
  },
  count: { color: colors.onPrimary, fontSize: 11, lineHeight: 14, fontWeight: '700' },
});
