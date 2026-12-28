import MapPin from 'lucide-react-native/icons/map-pin';
import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/button';
import { Field } from '@/components/form';
import { useLanguage } from '@/i18n';
import { fetchDistances, type Zone as ZoneData } from '@/lib/profile';
import { simplify } from '@/lib/validation';
import { colors, spacing, text } from '@/theme';

import { Choice } from './choice';
import type { SectionProps } from './types';

const DISTANCES_KM = [5, 10, 20, 30, 50];
const NAMED_ZONES = 6;

export function zoneName({ name, state }: ZoneData) {
  return state === 'DF' ? name : `${name} (${state})`;
}

/** Encuentra la zona por su nombre o por el de un barrio. "Samambaia Sul" también encuentra Samambaia. */
function matches({ name, neighborhoods }: ZoneData, search: string) {
  const zone = simplify(name);
  return zone.includes(search) || simplify(neighborhoods).includes(search) || search.includes(zone);
}

function Reach({ zoneId, maxDistanceKm, zones }: { zoneId: string; maxDistanceKm: number; zones: ZoneData[] }) {
  const { t } = useLanguage();
  const [distances, setDistances] = useState<{ zoneId: string; kmTo: Map<string, number> | null }>();

  useEffect(() => {
    let active = true;
    fetchDistances(zoneId)
      .then((rows) => new Map(rows.map(({ to_zone, km }) => [to_zone, km ?? Infinity])))
      .catch((error) => {
        console.warn('No se pudieron leer las distancias:', error);
        return null;
      })
      .then((kmTo) => {
        if (active) setDistances({ zoneId, kmTo });
      });
    return () => {
      active = false;
    };
  }, [zoneId]);

  if (distances?.zoneId !== zoneId) return null;
  const { kmTo } = distances;
  if (!kmTo) return <Text style={text.small}>{t('profile.reachFailed')}</Text>;

  const kmOf = (zone: ZoneData) => kmTo.get(zone.id) ?? Infinity;
  const reached = zones.filter((zone) => kmOf(zone) <= maxDistanceKm).sort((a, b) => kmOf(a) - kmOf(b));
  if (!reached.length) {
    return (
      <Text role="status" style={[text.body, styles.warning]}>
        {t('profile.reachNone')}
      </Text>
    );
  }
  const names = reached.slice(0, NAMED_ZONES).map(({ name }) => name);
  const hidden = reached.length - names.length;
  if (hidden) names.push(t('profile.more', { count: hidden }));
  return (
    <Text role="status" style={text.body}>
      {t('profile.reach', { zones: names.join(', ') })}
    </Text>
  );
}

export function Zone({ profile, catalog, onChange, problems }: SectionProps) {
  const { t } = useLanguage();
  const [search, setSearch] = useState('');
  const chosen = catalog.zones.find(({ id }) => id === profile.zoneId);
  const [choosing, setChoosing] = useState(!chosen);
  const isWorker = profile.role === 'worker';

  if (choosing || !chosen) {
    const query = simplify(search.trim());
    // Un profesional puede vivir en Goiás; los empleos son solo en el Distrito Federal.
    const found = catalog.zones.filter((zone) => (isWorker || zone.allows_jobs) && matches(zone, query));
    return (
      <>
        <Field
          label={t('profile.zoneSearch')}
          value={search}
          onChangeText={setSearch}
          autoCorrect={false}
          problem={problems.zoneId && t(problems.zoneId)}
        />
        {found.map((zone) => (
          <Choice
            key={zone.id}
            label={zoneName(zone)}
            detail={zone.neighborhoods}
            selected={zone.id === profile.zoneId}
            onPress={() => {
              onChange({ zoneId: zone.id });
              setChoosing(false);
            }}
          />
        ))}
        {!found.length && (
          <Text role="status" style={text.body}>
            {t(isWorker ? 'profile.zoneNotFound' : 'profile.zoneNotFoundEmployer')}
          </Text>
        )}
      </>
    );
  }

  return (
    <>
      <View style={styles.chosen}>
        <MapPin color={colors.primary} size={24} />
        <Text style={[text.heading, styles.chosenName]}>{zoneName(chosen)}</Text>
        <Button kind="plain" label={t('profile.zoneChange')} onPress={() => setChoosing(true)} />
      </View>
      {isWorker && (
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
            <Reach zoneId={chosen.id} maxDistanceKm={profile.maxDistanceKm} zones={catalog.zones} />
          )}
        </View>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  chosen: { flexDirection: 'row', alignItems: 'center', gap: spacing.s },
  chosenName: { flex: 1 },
  distance: { gap: spacing.s },
  options: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.s },
  warning: { color: colors.warning, fontWeight: '600' },
});
