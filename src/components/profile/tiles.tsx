import Pencil from 'lucide-react-native/icons/pencil';
import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Tile } from '@/components/bento';
import { zoneName } from '@/components/zone-picker';
import { useLanguage } from '@/i18n';
import { shifts, weekdays, type Profile } from '@/lib/profile';
import type { Section } from '@/lib/sections';
import { useAccount } from '@/lib/session';
import { bento, colors, spacing, text } from '@/theme';

const LISTED_SKILLS = 4;

type PartProps = {
  profile: Profile;
  /** En el perfil propio, cada mosaico abre su edición. */
  editable?: boolean;
};

type PartTileProps = Pick<PartProps, 'editable'> & { section: Section; title: string; rows?: 2; children: ReactNode };

function PartTile({ section, title, rows, editable, children }: PartTileProps) {
  const { t } = useLanguage();
  return (
    <Tile href={editable ? `/perfil/${section}` : undefined} rows={rows}>
      <View style={styles.header}>
        <Text role="heading" aria-level={2} style={styles.title}>
          {title}
        </Text>
        {editable && <Pencil color={colors.primary} size={16} aria-label={t('common.edit')} />}
      </View>
      {children}
    </Tile>
  );
}

export function SkillsTile({ profile, editable }: PartProps) {
  const { language, t } = useLanguage();
  const { trades } = useAccount().catalog;
  const known = trades.flatMap(({ skills }) => skills).filter(({ id }) => profile.skills[id]);
  // En el perfil propio la lista completa está a un toque; en el de otra persona, no.
  const listed = editable ? known.slice(0, LISTED_SKILLS) : known;
  const hidden = known.length - listed.length;
  return (
    <PartTile section="habilidades" title={t('profile.skills')} rows={2} editable={editable}>
      <View style={styles.skills}>
        {listed.map((skill) => (
          <View key={skill.id}>
            <Text style={text.heading}>{skill[`name_${language}`]}</Text>
            <Text style={styles.detail}>{t(`levels.${profile.skills[skill.id]!}`)}</Text>
          </View>
        ))}
        {hidden > 0 && <Text style={styles.detail}>{t('common.more', { count: hidden })}</Text>}
      </View>
    </PartTile>
  );
}

export function ZoneTile({ profile, editable }: PartProps) {
  const { t } = useLanguage();
  const { zones } = useAccount().catalog;
  const zone = zones.find(({ id }) => id === profile.zoneId);
  const { maxDistanceKm: km } = profile;
  return (
    <PartTile section="regiao" title={t('profile.zone')} editable={editable}>
      <View>
        <Text style={text.heading}>{zone && zoneName(zone)}</Text>
        {editable && profile.role === 'worker' && (
          <Text style={styles.detail}>{km ? t('profile.distanceUpTo', { km }) : t('profile.distanceAll')}</Text>
        )}
      </View>
    </PartTile>
  );
}

export function AvailabilityTile({ profile: { availability }, editable }: PartProps) {
  const { t } = useLanguage();
  return (
    <PartTile section="disponibilidade" title={t('profile.availability')} editable={editable}>
      <View style={styles.week} aria-hidden>
        {weekdays.map((weekday) => (
          <View key={weekday} style={styles.weekday}>
            {shifts.map((shift) => (
              <View key={shift} style={[styles.slot, availability.includes(`${weekday}-${shift}`) && styles.free]} />
            ))}
          </View>
        ))}
      </View>
      <Text style={styles.detail}>{t('profile.availabilityCount', { count: availability.length })}</Text>
    </PartTile>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.s },
  title: { ...text.small, flexShrink: 1, fontWeight: '600' },
  skills: { flexGrow: 1, paddingTop: 12, gap: 12 },
  detail: { ...text.small, lineHeight: 19 },
  week: { flexDirection: 'row', gap: spacing.xs, paddingVertical: spacing.s },
  weekday: { flex: 1, maxWidth: 20, gap: spacing.xs },
  slot: { height: 8, borderRadius: bento.innerRadius / 2, backgroundColor: 'rgba(16, 35, 27, 0.14)' },
  free: { backgroundColor: colors.primary },
});
