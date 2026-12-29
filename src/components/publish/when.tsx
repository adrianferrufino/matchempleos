import { StyleSheet, Text, View } from 'react-native';

import { Choice } from '@/components/choice';
import { Field, ProblemText } from '@/components/form';
import { useJobTexts } from '@/components/job/texts';
import { ZonePicker } from '@/components/zone-picker';
import { useLanguage } from '@/i18n';
import { toJob } from '@/lib/job-draft';
import { weekdays } from '@/lib/profile';
import { daysBetween, formatTime, weekdayOf } from '@/lib/schedule';
import { useAccount } from '@/lib/session';
import { spacing, text } from '@/theme';

import { Calendar } from './calendar';
import type { StepProps } from './types';

export function When(props: StepProps) {
  const { draft, onChange, problems } = props;
  const { t } = useLanguage();
  const { zones } = useAccount().catalog;
  return (
    <>
      <ZonePicker
        zones={zones.filter(({ allows_jobs }) => allows_jobs)}
        zoneId={draft.zone_id}
        onChoose={(zone_id) => onChange({ zone_id })}
        notFound={t('profile.zoneNotFoundEmployer')}
        problem={problems.zone_id && t(problems.zone_id)}
      />
      <Dates {...props} />
    </>
  );
}

/** Los días y el horario. */
export function Dates({ draft, onChange, problems }: StepProps) {
  const { t } = useLanguage();
  const texts = useJobTexts();
  const job = toJob(draft);
  const included = daysBetween(draft.starts_on, draft.ends_on).map(weekdayOf);

  const toggle = (weekday: number) => {
    const others = draft.weekdays.filter((day) => day !== weekday);
    onChange({ weekdays: others.length === draft.weekdays.length ? [...others, weekday].sort() : others });
  };

  return (
    <>
      <View style={styles.group}>
        <Text role="heading" aria-level={2} style={text.heading}>
          {t('publish.days')}
        </Text>
        <Text style={text.small}>{t('publish.daysHint')}</Text>
        <Calendar
          startsOn={draft.starts_on}
          endsOn={draft.ends_on}
          onChange={(starts_on, ends_on) =>
            onChange({ starts_on, ends_on, weekdays: [...new Set(daysBetween(starts_on, ends_on).map(weekdayOf))].sort() })
          }
        />
        <ProblemText>{problems.starts_on && t(problems.starts_on)}</ProblemText>
      </View>

      {included.length > 1 && (
        <View role="group" aria-label={t('publish.weekdays')} style={styles.group}>
          <Text style={text.heading}>{t('publish.weekdays')}</Text>
          <View style={styles.options}>
            {weekdays
              .filter((weekday) => included.includes(weekday))
              .map((weekday) => (
                <Choice
                  key={weekday}
                  label={t(`weekdays.d${weekday}`)}
                  selected={draft.weekdays.includes(weekday)}
                  onPress={() => toggle(weekday)}
                />
              ))}
          </View>
          <ProblemText>{problems.weekdays && t(problems.weekdays)}</ProblemText>
        </View>
      )}

      <View style={styles.times}>
        {(['starts_at', 'ends_at'] as const).map((field) => (
          <View key={field} style={styles.time}>
            <Field
              label={t(field === 'starts_at' ? 'publish.startsAt' : 'publish.endsAt')}
              value={draft[field]}
              onChangeText={(time) => onChange({ [field]: formatTime(time) })}
              inputMode="numeric"
              placeholder={field === 'starts_at' ? '08:00' : '17:00'}
              maxLength={5}
              problem={problems[field] && t(problems[field])}
            />
          </View>
        ))}
      </View>

      <Text role="status" style={text.body}>
        {[
          job.starts_on && `${texts.dates(job)} (${texts.days(job)})`,
          job.starts_at && job.ends_at && job.starts_at !== job.ends_at && texts.hoursPerDay(job),
        ]
          .filter(Boolean)
          .join('. ')}
      </Text>
    </>
  );
}

const styles = StyleSheet.create({
  group: { gap: spacing.s },
  options: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.s },
  times: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.m },
  time: { flexGrow: 1, flexBasis: 120 },
});
