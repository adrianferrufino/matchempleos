import Star from 'lucide-react-native/icons/star';
import { StyleSheet, Text, View } from 'react-native';

import { useLanguage } from '@/i18n';
import { stars, type Stars } from '@/lib/ratings';
import { colors, spacing, text } from '@/theme';

import { selectedState } from './choice';
import { Touchable } from './touchable';

const SMALL = 18;
const LARGE = 32;

function StarIcon({ filled, size }: { filled: boolean; size: number }) {
  return <Star color={colors.primary} fill={filled ? colors.primary : 'none'} size={size} />;
}

/** Una calificación ya hecha. */
export function StarRow({ value }: { value: number }) {
  const { t } = useLanguage();
  return (
    <View role="img" aria-label={t('rating.outOf', { stars: value })} style={styles.row}>
      {stars.map((star) => (
        <StarIcon key={star} filled={star <= value} size={SMALL} />
      ))}
    </View>
  );
}

/** Para calificar: una estrella por cada valor, y debajo qué significa el elegido. */
export function StarPicker({ value, onChange }: { value: Stars | null; onChange: (value: Stars) => void }) {
  const { t } = useLanguage();
  return (
    <View style={styles.picker}>
      <View style={styles.choices}>
        {stars.map((star) => (
          <Touchable
            key={star}
            aria-label={`${t('rating.stars', { count: star })}: ${t(`rating.meaning${star}`)}`}
            {...selectedState(star === value)}
            onPress={() => onChange(star)}
            style={styles.choice}
          >
            <StarIcon filled={!!value && star <= value} size={LARGE} />
          </Touchable>
        ))}
      </View>
      <Text aria-hidden style={text.body}>
        {value ? t(`rating.meaning${value}`) : t('rating.pick')}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 2 },
  picker: { alignItems: 'center', gap: spacing.xs },
  choices: { alignSelf: 'stretch', flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center' },
  choice: { flexGrow: 1, flexBasis: 44, maxWidth: 64, minHeight: 56, alignItems: 'center', justifyContent: 'center' },
});
