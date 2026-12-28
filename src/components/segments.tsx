import { StyleSheet, Text, View } from 'react-native';

import { bento, colors, spacing } from '@/theme';

import { selectedState } from './choice';
import { Touchable } from './touchable';

type SegmentsProps<T extends string> = {
  options: readonly { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
};

/** Cambia entre listas de una misma pantalla. */
export function Segments<T extends string>({ options, value, onChange }: SegmentsProps<T>) {
  return (
    <View style={styles.segments}>
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <Touchable
            key={option.value}
            {...selectedState(selected)}
            onPress={() => onChange(option.value)}
            style={[styles.segment, selected && styles.selected]}
          >
            <Text style={[styles.label, selected && styles.selectedLabel]}>{option.label}</Text>
          </Touchable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  segments: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.s },
  segment: {
    flexGrow: 1,
    minHeight: 44,
    paddingHorizontal: spacing.m,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: bento.radius,
    backgroundColor: colors.sheet,
  },
  selected: { backgroundColor: colors.primaryDark },
  label: { color: colors.primaryDark, fontSize: 15, lineHeight: 20, fontWeight: '700' },
  selectedLabel: { color: colors.onPrimary },
});
