import { StyleSheet, Text, View } from 'react-native';

import { Choice } from '@/components/choice';
import { Field } from '@/components/form';
import { useJobTexts } from '@/components/job/texts';
import { useLanguage } from '@/i18n';
import { toJob } from '@/lib/job-draft';
import { formatAmount, formatMoney, MAX_PAY_CENTS, MIN_PAY_CENTS, parseAmount, payUnits } from '@/lib/pay';
import { spacing, text } from '@/theme';

import type { StepProps } from './types';
import { PayWarnings } from './warnings';

export function Payment({ draft, onChange, problems }: StepProps) {
  const { t } = useLanguage();
  const texts = useJobTexts();
  const job = toJob(draft);
  const limits = { min: formatMoney(MIN_PAY_CENTS), max: formatMoney(MAX_PAY_CENTS) };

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
        problem={problems.pay_cents && t(problems.pay_cents, limits)}
      />
      {draft.pay_cents >= MIN_PAY_CENTS && (
        <>
          <Text role="status" style={text.body}>
            {texts.total(job)}
          </Text>
          <PayWarnings job={job} />
        </>
      )}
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

const styles = StyleSheet.create({
  group: { gap: spacing.s },
  options: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.s },
});
