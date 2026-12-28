import Check from 'lucide-react-native/icons/check';
import { Platform, StyleSheet, Text, View } from 'react-native';

import { Touchable } from './touchable';
import { bento, colors, spacing, text } from '@/theme';

type ChoiceProps = {
  label: string;
  detail?: string;
  selected: boolean;
  onPress: () => void;
};

/** Cada plataforma tiene su propio atributo para decirle al lector de pantalla que un botón está marcado. */
export function selectedState(selected: boolean) {
  return Platform.OS === 'web' ? { 'aria-pressed': selected } : { 'aria-selected': selected };
}

/** Opción que se marca al tocarla. */
export function Choice({ label, detail, selected, onPress }: ChoiceProps) {
  return (
    <Touchable onPress={onPress} {...selectedState(selected)} style={[styles.choice, selected && styles.selected]}>
      <View style={styles.texts}>
        <Text style={[text.body, selected && styles.selectedLabel]}>{label}</Text>
        {!!detail && <Text style={text.small}>{detail}</Text>}
      </View>
      {selected && <Check color={colors.primary} size={20} />}
    </Touchable>
  );
}

const styles = StyleSheet.create({
  choice: {
    maxWidth: '100%',
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.s,
    paddingHorizontal: 12,
    paddingVertical: spacing.s,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: bento.innerRadius,
    backgroundColor: colors.surface,
  },
  selected: { borderColor: colors.primary, backgroundColor: colors.primarySoft },
  selectedLabel: { fontWeight: '700' },
  texts: { flexShrink: 1, flexGrow: 1 },
});
