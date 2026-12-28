import { StyleSheet, Text, View } from 'react-native';

import { Choice } from '@/components/choice';
import { Field } from '@/components/form';
import { useLanguage } from '@/i18n';
import { employerKinds } from '@/lib/profile';
import { formatDate } from '@/lib/validation';
import { spacing, text } from '@/theme';

import type { SectionProps } from './types';

export function Basics({ profile, onChange, problems }: SectionProps) {
  const { t } = useLanguage();
  const isEmployer = profile.role === 'employer';

  return (
    <>
      {isEmployer && (
        <View role="group" aria-label={t('profile.kind')} style={styles.group}>
          <Text style={styles.label}>{t('profile.kind')}</Text>
          {employerKinds.map((kind) => (
            <Choice
              key={kind}
              label={t(`profile.${kind}`)}
              selected={profile.kind === kind}
              onPress={() => onChange({ kind })}
            />
          ))}
        </View>
      )}
      {isEmployer && profile.kind === 'company' && (
        <Field
          label={t('profile.companyName')}
          value={profile.companyName}
          onChangeText={(companyName) => onChange({ companyName })}
          autoComplete="organization"
          maxLength={80}
          problem={problems.companyName && t(problems.companyName)}
        />
      )}
      <Field
        label={t('profile.name')}
        hint={t('profile.nameHint')}
        value={profile.fullName}
        onChangeText={(fullName) => onChange({ fullName })}
        autoComplete="name"
        maxLength={80}
        problem={problems.fullName && t(problems.fullName)}
      />
      <Field
        label={t('profile.birthDate')}
        hint={t('profile.birthDateHint')}
        value={profile.birthDate}
        onChangeText={(birthDate) => onChange({ birthDate: formatDate(birthDate) })}
        inputMode="numeric"
        maxLength={10}
        problem={problems.birthDate && t(problems.birthDate)}
      />
      <Field
        label={t('profile.about')}
        hint={t(isEmployer ? 'profile.aboutEmployerHint' : 'profile.aboutWorkerHint')}
        value={profile.about}
        onChangeText={(about) => onChange({ about })}
        multiline
        maxLength={500}
      />
    </>
  );
}

const styles = StyleSheet.create({
  group: { gap: spacing.s },
  label: { ...text.body, fontWeight: '600' },
});
