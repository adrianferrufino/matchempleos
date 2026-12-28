import Check from 'lucide-react-native/icons/check';
import { StyleSheet, Text, View } from 'react-native';

import { selectedState } from '@/components/choice';
import { ProblemText } from '@/components/form';
import { Touchable } from '@/components/touchable';
import { useLanguage } from '@/i18n';
import { shifts, weekdays, type Slot } from '@/lib/profile';
import { bento, colors, spacing, text } from '@/theme';

import type { SectionProps } from './types';

export function Availability({ profile: { availability }, onChange, problems }: SectionProps) {
  const { t } = useLanguage();

  const mark = (slots: Slot[], marked: boolean) => {
    const others = availability.filter((slot) => !slots.includes(slot));
    onChange({ availability: marked ? [...others, ...slots] : others });
  };

  return (
    <>
      <Text style={text.body}>{t('profile.availabilityHint')}</Text>
      <View style={styles.row}>
        <View style={styles.day} />
        {shifts.map((shift) => {
          const wholeWeek = weekdays.map((weekday): Slot => `${weekday}-${shift}`);
          const complete = wholeWeek.every((slot) => availability.includes(slot));
          return (
            <Touchable
              key={shift}
              aria-label={t('profile.allWeek', { shift: t(`shifts.${shift}`) })}
              {...selectedState(complete)}
              onPress={() => mark(wholeWeek, !complete)}
              style={styles.shift}
            >
              <Text style={styles.shiftName}>{t(`shifts.${shift}`)}</Text>
              <Text style={styles.hours}>{t(`shifts.${shift}Text`)}</Text>
            </Touchable>
          );
        })}
      </View>
      {weekdays.map((weekday) => {
        const day = t(`weekdays.d${weekday}`);
        return (
          <View key={weekday} style={styles.row}>
            <Text style={[text.body, styles.day]}>{day}</Text>
            {shifts.map((shift) => {
              const slot: Slot = `${weekday}-${shift}`;
              const selected = availability.includes(slot);
              return (
                <Touchable
                  key={shift}
                  aria-label={`${day}, ${t(`shifts.${shift}`)}`}
                  {...selectedState(selected)}
                  onPress={() => mark([slot], !selected)}
                  style={[styles.slot, selected && styles.selected]}
                >
                  {selected && <Check color={colors.onPrimary} size={20} />}
                </Touchable>
              );
            })}
          </View>
        );
      })}
      <ProblemText>{problems.availability && t(problems.availability)}</ProblemText>
    </>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.s },
  day: { width: 76 },
  shift: { flex: 1, minHeight: 48, alignItems: 'center', justifyContent: 'center' },
  shiftName: { color: colors.primaryDark, fontSize: 15, lineHeight: 20, fontWeight: '700' },
  hours: { ...text.small, fontSize: 12, lineHeight: 16 },
  slot: {
    flex: 1,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: bento.innerRadius,
    backgroundColor: colors.surface,
  },
  selected: { borderColor: colors.primary, backgroundColor: colors.primary },
});
