import TriangleAlert from 'lucide-react-native/icons/triangle-alert';
import { StyleSheet, Text, View } from 'react-native';

import { useLanguage } from '@/i18n';
import type { Job } from '@/lib/jobs';
import { formatMoney, hourCents, minimumHourCents } from '@/lib/pay';
import { daysBetween } from '@/lib/schedule';
import { useAccount } from '@/lib/session';
import { bento, colors, text } from '@/theme';

const DAYS_IN_MONTH = 28;
const MAX_HOME_DAYS = 2; // Por semana, según la LC 150/2015.

/** Avisa algo que conviene revisar. No impide publicar. */
function Warning({ children }: { children: string }) {
  return (
    <View style={styles.warning}>
      <TriangleAlert color={colors.warning} size={20} />
      <Text role="status" style={styles.text}>
        {children}
      </Text>
    </View>
  );
}

export function PayWarnings({ job }: { job: Job }) {
  const { t } = useLanguage();
  const { wages } = useAccount().catalog;
  const hour = hourCents(job);
  const minimum = minimumHourCents(wages, job.ends_on);
  const isShort = daysBetween(job.starts_on, job.ends_on).length < DAYS_IN_MONTH;
  return (
    <>
      {hour < minimum && (
        <Warning>
          {t('publish.belowMinimum', { hour: formatMoney(Math.floor(hour)), minimum: formatMoney(minimum) })}
        </Warning>
      )}
      {job.pay_unit === 'month' && isShort && <Warning>{t('publish.shortMonth')}</Warning>}
    </>
  );
}

/** Quien contrata para su casa puede estar creando, sin saberlo, un empleo doméstico. */
export function HomeWorkWarning({ job }: { job: Job }) {
  const { t } = useLanguage();
  const { role, kind } = useAccount().profile;
  if (role !== 'employer' || kind !== 'person' || job.weekdays.length <= MAX_HOME_DAYS) return null;
  return <Warning>{t('publish.homeWork')}</Warning>;
}

const styles = StyleSheet.create({
  warning: {
    flexDirection: 'row',
    gap: 12,
    padding: 12,
    borderRadius: bento.innerRadius,
    backgroundColor: colors.sunSoft,
  },
  text: { ...text.body, flex: 1, color: colors.warning },
});
