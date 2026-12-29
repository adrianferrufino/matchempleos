import MapPin from 'lucide-react-native/icons/map-pin';
import { StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/button';
import { Field, Panel } from '@/components/form';
import { QueryView } from '@/components/query-view';
import { useLanguage } from '@/i18n';
import { usePerson, type checkContact, type Contact, type Deal } from '@/lib/deals';
import { useAccount } from '@/lib/session';
import { formatPhone, parsePhone } from '@/lib/validation';
import { colors, spacing, text } from '@/theme';

type PhoneFieldProps = { hint: string; value: string; onChange: (phone: string) => void; problem?: string };

export function PhoneField({ hint, value, onChange, problem }: PhoneFieldProps) {
  const { t } = useLanguage();
  return (
    <Field
      label={t('contact.phone')}
      hint={hint}
      value={value}
      onChangeText={(phone) => onChange(formatPhone(phone))}
      inputMode="tel"
      autoComplete="tel"
      problem={problem}
    />
  );
}

type ContactFieldsProps = {
  value: Contact;
  onChange: (contact: Contact) => void;
  problems: ReturnType<typeof checkContact>;
  /** Quién los va a ver. */
  name: string | null;
};

/** Lo que la otra persona va a ver si cierran un acuerdo. */
export function ContactFields({ value, onChange, problems, name }: ContactFieldsProps) {
  const { t } = useLanguage();
  const { role } = useAccount().profile;
  return (
    <>
      <Text role="heading" aria-level={2} style={text.heading}>
        {t('contact.title')}
      </Text>
      <PhoneField
        hint={t('contact.phoneHint', { name })}
        value={value.phone}
        onChange={(phone) => onChange({ ...value, phone })}
        problem={problems.phone && t(problems.phone)}
      />
      {role === 'employer' && (
        <Field
          label={t('contact.address')}
          hint={t('contact.addressHint', { name })}
          value={value.address}
          onChangeText={(address) => onChange({ ...value, address })}
          autoComplete="street-address"
          maxLength={200}
          problem={problems.address && t(problems.address)}
        />
      )}
    </>
  );
}

/** Con quién es el acuerdo, cómo llamarle y dónde es el trabajo. */
export function AgreedContact({ deal }: { deal: Deal }) {
  const { t } = useLanguage();
  const { role } = useAccount().profile;
  const person = usePerson(role === 'worker' ? deal.employer_id : deal.worker_id);
  return (
    <QueryView query={person}>
      {({ name, phone }) => (
        <Panel>
          <Text role="heading" aria-level={2} style={text.heading}>
            {name}
          </Text>
          <Button label={t('contact.call', { phone })} href={`tel:+55${parsePhone(phone)}`} />
          <View style={styles.address}>
            <MapPin color={colors.primary} size={20} />
            <Text style={styles.text}>{deal.jobs.job_addresses?.address}</Text>
          </View>
        </Panel>
      )}
    </QueryView>
  );
}

const styles = StyleSheet.create({
  address: { flexDirection: 'row', gap: spacing.s },
  text: { ...text.body, flex: 1 },
});
