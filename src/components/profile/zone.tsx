import { useQuery } from '@tanstack/react-query';
import { StyleSheet, Text, View } from 'react-native';

import { Choice } from '@/components/choice';
import { ZonePicker } from '@/components/zone-picker';
import { useLanguage } from '@/i18n';
import { fetchDistances, type Zone as ZoneData } from '@/lib/profile';
import { colors, spacing, text } from '@/theme';

import type { SectionProps } from './types';

const DISTANCES_KM = [5, 10, 20, 30, 50];
const NAMED_ZONES = 6;

function Reach({ zoneId, maxDistanceKm, zones }: { zoneId: string; maxDistanceKm: number; zones: ZoneData[] }) {
  const { t } = useLanguage();
  const { data: distances, isError } = useQuery({
    queryKey: ['distances', zoneId],
    queryFn: () => fetchDistances(zoneId),
    staleTime: Infinity,
  });

  if (isError) return <Text style={text.small}>{t('profile.reachFailed')}</Text>;
  if (!distances) return null;

  // Ya vienen de la más cercana a la más lejana.
  const reached = distances
    .filter(({ km }) => km !== null && km <= maxDistanceKm)
    .flatMap(({ to_zone }) => zones.find(({ id }) => id === to_zone)?.name ?? []);
  if (!reached.length) {
    return (
      <Text role="status" style={[text.body, styles.warning]}>
        {t('profile.reachNone')}
      </Text>
    );
  }
  const names = reached.slice(0, NAMED_ZONES);
  const hidden = reached.length - names.length;
  if (hidden) names.push(t('common.more', { count: hidden }));
  return (
    <Text role="status" style={text.body}>
      {t('profile.reach', { zones: names.join(', ') })}
    </Text>
  );
}

export function Zone({ profile, catalog, onChange, problems }: SectionProps) {
  const { t } = useLanguage();
  const isWorker = profile.role === 'worker';
  // Un profesional puede vivir en Goiás; los trabajos son solo en el Distrito Federal.
  const zones = catalog.zones.filter(({ allows_jobs }) => isWorker || allows_jobs);

  return (
    <>
      <ZonePicker
        zones={zones}
        zoneId={profile.zoneId}
        onChoose={(zoneId) => onChange({ zoneId })}
        notFound={t(isWorker ? 'profile.zoneNotFound' : 'profile.zoneNotFoundEmployer')}
        problem={problems.zoneId && t(problems.zoneId)}
      />
      {isWorker && profile.zoneId && (
        <View role="group" aria-label={t('profile.distance')} style={styles.distance}>
          <Text role="heading" aria-level={2} style={text.heading}>
            {t('profile.distance')}
          </Text>
          <Text style={text.small}>{t('profile.distanceHint')}</Text>
          <View style={styles.options}>
            {[...DISTANCES_KM, null].map((km) => (
              <Choice
                key={km}
                label={km ? `${km} km` : t('profile.distanceAll')}
                selected={profile.maxDistanceKm === km}
                onPress={() => onChange({ maxDistanceKm: km })}
              />
            ))}
          </View>
          {profile.maxDistanceKm === null ? (
            <Text role="status" style={text.body}>
              {t('profile.reachAll')}
            </Text>
          ) : (
            <Reach zoneId={profile.zoneId} maxDistanceKm={profile.maxDistanceKm} zones={catalog.zones} />
          )}
        </View>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  distance: { gap: spacing.s },
  options: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.s },
  warning: { color: colors.warning, fontWeight: '600' },
});
