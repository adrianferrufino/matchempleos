import Briefcase from 'lucide-react-native/icons/briefcase';
import Pencil from 'lucide-react-native/icons/pencil';
import User from 'lucide-react-native/icons/user';
import { StyleSheet, Text, View } from 'react-native';

import { Tile } from '@/components/bento';
import { HeroShapes } from '@/components/mosaic';
import { useLanguage } from '@/i18n';
import type { Profile } from '@/lib/profile';
import { colors, spacing, text } from '@/theme';

const LONG_NAME = 20;

/** Mosaico principal de un perfil: quién es. */
export function IdentityTile({ profile, editable }: { profile: Profile; editable?: boolean }) {
  const { t } = useLanguage();
  const RoleIcon = profile.role === 'worker' ? User : Briefcase;
  const name = profile.companyName || profile.fullName;
  return (
    <Tile main rows={2} href={editable ? '/perfil/dados' : undefined} style={styles.tile}>
      <HeroShapes />
      <View style={styles.role}>
        <RoleIcon color={colors.onPrimaryMuted} size={20} />
        <Text style={styles.roleLabel}>{t(`profile.${profile.role}`)}</Text>
      </View>
      <View style={styles.identity}>
        <Text role="heading" aria-level={1} style={[styles.name, name.length > LONG_NAME && styles.longName]}>
          {name}
        </Text>
        {!!profile.companyName && <Text style={styles.about}>{profile.fullName}</Text>}
        {!!profile.about && (
          <Text style={styles.about} numberOfLines={editable ? 3 : undefined}>
            {profile.about}
          </Text>
        )}
      </View>
      {editable && (
        <View style={styles.role}>
          <Pencil color={colors.onPrimary} size={16} />
          <Text style={styles.edit}>{t('common.edit')}</Text>
        </View>
      )}
    </Tile>
  );
}

const styles = StyleSheet.create({
  tile: { padding: spacing.l, gap: spacing.m },
  role: { flexDirection: 'row', alignItems: 'center', gap: spacing.s },
  roleLabel: { color: colors.onPrimaryMuted, fontSize: 15, lineHeight: 20, fontWeight: '600' },
  identity: { width: '78%', gap: spacing.s },
  name: { ...text.display, color: colors.onPrimary },
  longName: { ...text.title, color: colors.onPrimary },
  about: { ...text.body, color: colors.onPrimaryMuted },
  edit: { color: colors.onPrimary, fontSize: 15, lineHeight: 20, fontWeight: '600' },
});
