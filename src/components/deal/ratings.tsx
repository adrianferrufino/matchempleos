import { StyleSheet, Text, View } from 'react-native';

import { useJobTexts } from '@/components/job/texts';
import { StarRow } from '@/components/stars';
import { useLanguage } from '@/i18n';
import type { Deal } from '@/lib/deals';
import { useDealRatings } from '@/lib/ratings';
import { useAccount } from '@/lib/session';
import { bento, colors, spacing, text } from '@/theme';

import { useDealTexts } from './texts';

/** Cómo se calificaron las dos personas. La propia dice cuándo la verá la otra. */
export function DealRatings({ deal }: { deal: Deal }) {
  const { t } = useLanguage();
  const texts = useJobTexts();
  const { userId } = useAccount();
  const name = useDealTexts().nameOf(deal);
  const ratings = useDealRatings(deal.id).data ?? [];
  return ratings.map(({ id, subject_id, stars, comment, published_at }) => {
    const mine = subject_id !== userId;
    const isWaiting = new Date(published_at) > new Date();
    return (
      <View key={id} style={[styles.rating, mine && styles.mine]}>
        <Text style={text.heading}>{t(mine ? 'rating.mine' : 'rating.theirs', { name })}</Text>
        <StarRow value={stars} />
        {!!comment && (
          <Text selectable style={text.body}>
            {comment}
          </Text>
        )}
        {isWaiting && <Text style={text.small}>{t('rating.waiting', { name, day: texts.longDay(published_at) })}</Text>}
      </View>
    );
  });
}

const styles = StyleSheet.create({
  rating: {
    alignSelf: 'flex-start',
    width: '86%',
    gap: spacing.xs,
    padding: bento.padding,
    borderRadius: bento.radius,
    backgroundColor: colors.surface,
  },
  mine: { alignSelf: 'flex-end' },
});
