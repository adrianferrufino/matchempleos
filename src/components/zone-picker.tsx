import MapPin from 'lucide-react-native/icons/map-pin';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { useLanguage } from '@/i18n';
import type { Zone } from '@/lib/profile';
import { simplify } from '@/lib/validation';
import { colors, spacing, text } from '@/theme';

import { Button } from './button';
import { Choice } from './choice';
import { Field } from './form';

export function zoneName({ name, state }: Zone) {
  return state === 'DF' ? name : `${name} (${state})`;
}

/** Encuentra la zona por su nombre o por el de un barrio. "Samambaia Sul" también encuentra Samambaia. */
function matches({ name, neighborhoods }: Zone, search: string) {
  const zone = simplify(name);
  return zone.includes(search) || simplify(neighborhoods).includes(search) || search.includes(zone);
}

type ZonePickerProps = {
  zones: Zone[];
  zoneId: string | null;
  onChoose: (zoneId: string) => void;
  /** Qué decir si la búsqueda no encuentra nada. */
  notFound: string;
  problem?: string;
};

/** Busca una zona. Cuando ya hay una elegida, muestra solo esa. */
export function ZonePicker({ zones, zoneId, onChoose, notFound, problem }: ZonePickerProps) {
  const { t } = useLanguage();
  const [search, setSearch] = useState('');
  const chosen = zones.find(({ id }) => id === zoneId);
  const [choosing, setChoosing] = useState(!chosen);

  if (chosen && !choosing) {
    return (
      <View style={styles.chosen}>
        <MapPin color={colors.primary} size={24} />
        <Text style={[text.heading, styles.name]}>{zoneName(chosen)}</Text>
        <Button kind="plain" label={t('profile.zoneChange')} onPress={() => setChoosing(true)} />
      </View>
    );
  }

  const query = simplify(search.trim());
  const found = zones.filter((zone) => matches(zone, query));
  return (
    <>
      <Field
        label={t('profile.zoneSearch')}
        value={search}
        onChangeText={setSearch}
        autoCorrect={false}
        problem={problem}
      />
      {found.map((zone) => (
        <Choice
          key={zone.id}
          label={zoneName(zone)}
          detail={zone.neighborhoods}
          selected={zone.id === zoneId}
          onPress={() => {
            onChoose(zone.id);
            setChoosing(false);
          }}
        />
      ))}
      {!found.length && (
        <Text role="status" style={text.body}>
          {notFound}
        </Text>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  chosen: { flexDirection: 'row', alignItems: 'center', gap: spacing.s },
  name: { flex: 1 },
});
