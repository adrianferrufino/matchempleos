import { StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/button';
import { useLanguage } from '@/i18n';
import { spacing, text } from '@/theme';

import type { Answer } from './swipe-card';

type AnswerButtonsProps = {
  onAnswer: (answer: Answer) => void;
  busy?: boolean;
  /** Sin esto solo se puede decir que sí. */
  canDismiss?: boolean;
};

/** Las respuestas a un trabajo, con lo que implica decir que sí. */
export function AnswerButtons({ onAnswer, busy, canDismiss = true }: AnswerButtonsProps) {
  const { t } = useLanguage();
  return (
    <View style={styles.answers}>
      <Text style={styles.sharing}>{t('offers.sharing')}</Text>
      <View style={styles.buttons}>
        {canDismiss && (
          <View style={styles.button}>
            <Button kind="plain" label={t('offers.dismiss')} busy={busy} onPress={() => onAnswer('dismissed')} />
          </View>
        )}
        <View style={styles.button}>
          <Button label={t('offers.interest')} busy={busy} onPress={() => onAnswer('interested')} />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  answers: { gap: spacing.s },
  sharing: { ...text.small, textAlign: 'center' },
  buttons: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.s },
  button: { flexGrow: 1, flexBasis: 140 },
});
