import type { Metadata } from 'expo-router/server';
import Briefcase from 'lucide-react-native/icons/briefcase';
import Building from 'lucide-react-native/icons/building-2';
import Pencil from 'lucide-react-native/icons/pencil';
import User from 'lucide-react-native/icons/user';
import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Bento, Half, Row, Tile } from '@/components/bento';
import { HeroShapes } from '@/components/mosaic';
import { zoneName } from '@/components/profile/zone';
import { LoadingScreen, Screen } from '@/components/screen';
import { LanguageButton, SignOutButton, TopBar } from '@/components/top-bar';
import { useLanguage } from '@/i18n';
import { pt } from '@/i18n/pt';
import { shifts, weekdays, type Catalog, type Profile } from '@/lib/profile';
import type { Section } from '@/lib/sections';
import { useSession } from '@/lib/session';
import { bento, colors, spacing, text } from '@/theme';

const LISTED_SKILLS = 4;
const LONG_NAME = 20;

export function generateMetadata(): Metadata {
  return { title: pt.common.yourProfile };
}

/** Mosaico que abre la edición de una parte del perfil. */
function EditTile({ section, title, rows, children }: { section: Section; title: string; rows?: 2; children: ReactNode }) {
  const { t } = useLanguage();
  return (
    <Tile href={`/perfil/${section}`} rows={rows}>
      <View style={styles.tileHeader}>
        <Text role="heading" aria-level={2} style={styles.tileTitle}>
          {title}
        </Text>
        <Pencil color={colors.primary} size={16} aria-label={t('common.edit')} />
      </View>
      {children}
    </Tile>
  );
}

function SkillsTile({ profile, catalog }: { profile: Profile; catalog: Catalog }) {
  const { language, t } = useLanguage();
  const chosen = catalog.trades.flatMap(({ skills }) => skills).filter(({ id }) => profile.skills[id]);
  const hidden = chosen.length - LISTED_SKILLS;
  return (
    <EditTile section="habilidades" title={t('profile.skills')} rows={2}>
      <View style={styles.skills}>
        {chosen.slice(0, LISTED_SKILLS).map((skill) => (
          <View key={skill.id}>
            <Text style={text.heading}>{skill[`name_${language}`]}</Text>
            <Text style={styles.detail}>{t(`levels.${profile.skills[skill.id]!}`)}</Text>
          </View>
        ))}
        {hidden > 0 && <Text style={styles.detail}>{t('profile.more', { count: hidden })}</Text>}
      </View>
    </EditTile>
  );
}

function ZoneTile({ profile, catalog }: { profile: Profile; catalog: Catalog }) {
  const { t } = useLanguage();
  const zone = catalog.zones.find(({ id }) => id === profile.zoneId);
  const { maxDistanceKm: km } = profile;
  return (
    <EditTile section="regiao" title={t('profile.zone')}>
      <View>
        <Text style={text.heading}>{zone && zoneName(zone)}</Text>
        {profile.role === 'worker' && (
          <Text style={styles.detail}>{km ? t('profile.distanceUpTo', { km }) : t('profile.distanceAll')}</Text>
        )}
      </View>
    </EditTile>
  );
}

function AvailabilityTile({ availability }: { availability: Profile['availability'] }) {
  const { t } = useLanguage();
  return (
    <EditTile section="disponibilidade" title={t('profile.availability')}>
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
    </EditTile>
  );
}

export default function ProfileScreen() {
  const { t } = useLanguage();
  const { session } = useSession();
  if (session.status !== 'ready') return <LoadingScreen />;

  const { catalog, profile } = session;
  const isWorker = profile.role === 'worker';
  const RoleIcon = isWorker ? User : Briefcase;
  const KindIcon = profile.kind === 'company' ? Building : User;
  const name = profile.companyName || profile.fullName;

  return (
    <Screen title={t('common.yourProfile')}>
      <TopBar>
        <SignOutButton />
        <LanguageButton />
      </TopBar>
      <Bento>
        <Half>
          <Tile main rows={2} href="/perfil/dados" style={styles.hero}>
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
                <Text style={styles.about} numberOfLines={3}>
                  {profile.about}
                </Text>
              )}
            </View>
            <View style={styles.role}>
              <Pencil color={colors.onPrimary} size={16} />
              <Text style={styles.edit}>{t('common.edit')}</Text>
            </View>
          </Tile>
        </Half>
        <Half>
          {isWorker ? (
            <Row>
              <SkillsTile profile={profile} catalog={catalog} />
              <>
                <ZoneTile profile={profile} catalog={catalog} />
                <AvailabilityTile availability={profile.availability} />
              </>
            </Row>
          ) : (
            <>
              <Row>
                <ZoneTile profile={profile} catalog={catalog} />
                <Tile>
                  <KindIcon color={colors.primary} size={24} />
                  <Text style={text.heading}>{t(`profile.${profile.kind}`)}</Text>
                </Tile>
              </Row>
              <Tile>
                <View style={styles.tileHeader}>
                  <Text role="heading" aria-level={2} style={styles.tileTitle}>
                    {t('profile.jobs')}
                  </Text>
                  <Briefcase color={colors.primary} size={16} />
                </View>
                <Text style={styles.detail}>{t('profile.jobsText')}</Text>
              </Tile>
            </>
          )}
        </Half>
      </Bento>
      {isWorker && <Text style={text.small}>{t('profile.offersText')}</Text>}
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { padding: spacing.l, gap: spacing.m },
  role: { flexDirection: 'row', alignItems: 'center', gap: spacing.s },
  roleLabel: { color: colors.onPrimaryMuted, fontSize: 15, lineHeight: 20, fontWeight: '600' },
  identity: { width: '78%', gap: spacing.s },
  name: { ...text.display, color: colors.onPrimary },
  longName: { ...text.title, color: colors.onPrimary },
  about: { ...text.body, color: colors.onPrimaryMuted },
  edit: { color: colors.onPrimary, fontSize: 15, lineHeight: 20, fontWeight: '600' },
  tileHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.s },
  tileTitle: { ...text.small, flexShrink: 1, fontWeight: '600' },
  skills: { flexGrow: 1, paddingTop: 12, gap: 12 },
  detail: { ...text.small, lineHeight: 19 },
  week: { flexDirection: 'row', gap: spacing.xs, paddingVertical: spacing.s },
  weekday: { flex: 1, maxWidth: 20, gap: spacing.xs },
  slot: { height: 8, borderRadius: bento.innerRadius / 2, backgroundColor: 'rgba(16, 35, 27, 0.14)' },
  free: { backgroundColor: colors.primary },
});
