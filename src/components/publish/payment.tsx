import { StyleSheet, Text, View } from 'react-native';

import { Choice } from '@/components/choice';
import { Field } from '@/components/form';
import { useJobTexts } from '@/components/job/texts';
import { useLanguage } from '@/i18n';
import { toJob } from '@/lib/job-draft';
import { formatAmount, MIN_PAY_CENTS, parseAmount, payLimits, payUnits } from '@/lib/pay';
import { spacing, text } from '@/theme';

import type { StepProps } from './types';
import { PayWarnings } from './warnings';

export function Payment(props: StepProps) {
  const { draft, onChange } = props;
  const { t } = useLanguage();
  return (
    <>
      <Pay {...props} />
      <Field
        label={t('publish.details')}
        hint={t('publish.detailsHint')}
        value={draft.details}
        onChangeText={(details) => onChange({ details })}
        multiline
        maxLength={500}
      />
    </>
  );
}

/** Cada cuánto se paga y cuánto. */
export function Pay({ draft, onChange, problems }: StepProps) {
  const { t } = useLanguage();
  const texts = useJobTexts();
  const job = toJob(draft);

  return (
    <>
      <View role="group" aria-label={t('publish.payUnit')} style={styles.group}>
        <Text style={text.heading}>{t('publish.payUnit')}</Text>
        <View style={styles.options}>
          {payUnits.map((unit) => (
            <Choice
              key={unit}
              label={t(`publish.${unit}`)}
              selected={draft.pay_unit === unit}
              onPress={() => onChange({ pay_unit: unit })}
            />
          ))}
        </View>
      </View>
      <Field
        label={t(`publish.${draft.pay_unit}Amount`)}
        value={formatAmount(draft.pay_cents)}
        onChangeText={(amount) => onChange({ pay_cents: parseAmount(amount) })}
        inputMode="numeric"
        placeholder="0,00"
        problem={problems.pay_cents && t(problems.pay_cents, payLimits)}
      />
      {draft.pay_cents >= MIN_PAY_CENTS && (
        <>
          <Text role="status" style={text.body}>
            {texts.total(job)}
          </Text>
          <PayWarnings job={job} />
        </>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  group: { gap: spacing.s },
  options: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.s },
});
