import ChevronLeft from 'lucide-react-native/icons/chevron-left';
import ChevronRight from 'lucide-react-native/icons/chevron-right';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { selectedState } from '@/components/choice';
import { useJobTexts } from '@/components/job/texts';
import { Touchable } from '@/components/touchable';
import { useLanguage } from '@/i18n';
import { addDays, daysBetween, today, weekdayOf } from '@/lib/schedule';
import { bento, colors, text } from '@/theme';

const MAX_DAYS_AHEAD = 365; // Igual que en `publish_job`.
const DAYS_IN_WEEK = 7;

type CalendarProps = {
  startsOn: string;
  endsOn: string;
  onChange: (startsOn: string, endsOn: string) => void;
};

/** Elige un día o varios seguidos: el primer toque marca el inicio y el segundo, si es posterior, el final. */
export function Calendar({ startsOn, endsOn, onChange }: CalendarProps) {
  const { t } = useLanguage();
  const { formatDay } = useJobTexts();
  const first = today();
  const last = addDays(first, MAX_DAYS_AHEAD);
  const [month, setMonth] = useState(`${(startsOn || first).slice(0, 7)}-01`);
  const nextMonth = `${addDays(month, 31).slice(0, 7)}-01`;
  const previousMonth = `${addDays(month, -1).slice(0, 7)}-01`;

  const days = daysBetween(month, addDays(nextMonth, -1));
  const blanks = weekdayOf(month) % DAYS_IN_WEEK; // En Brasil la semana del calendario empieza en domingo.
  const cells = [...Array<string>(blanks).fill(''), ...days];
  const weeks = Array.from({ length: Math.ceil(cells.length / DAYS_IN_WEEK) }, (_, week) =>
    Array.from({ length: DAYS_IN_WEEK }, (__, day) => cells[week * DAYS_IN_WEEK + day] ?? ''),
  );

  const choose = (day: string) => {
    const isEnd = startsOn && startsOn === endsOn && day > startsOn;
    onChange(isEnd ? startsOn : day, day);
  };

  const arrows = [
    { icon: ChevronLeft, label: t('publish.previousMonth'), to: previousMonth, disabled: month <= first },
    { icon: ChevronRight, label: t('publish.nextMonth'), to: nextMonth, disabled: nextMonth > last },
  ];

  return (
    <View>
      <View style={styles.header}>
        <Text role="heading" aria-level={3} style={styles.month}>
          {formatDay(month, { month: 'long', year: 'numeric' })}
        </Text>
        {arrows.map(({ icon: Icon, label, to, disabled }) => (
          <Touchable
            key={label}
            aria-label={label}
            disabled={disabled}
            onPress={() => setMonth(to)}
            style={[styles.arrow, disabled && styles.disabled]}
          >
            <Icon color={colors.primaryDark} size={24} />
          </Touchable>
        ))}
      </View>
      <View style={styles.week} aria-hidden>
        {weeks[1].map((day) => (
          <Text key={day} style={styles.weekday}>
            {formatDay(day, { weekday: 'narrow' })}
          </Text>
        ))}
      </View>
      {weeks.map((week, index) => (
        <View key={index} style={styles.week}>
          {week.map((day, position) => {
            if (!day) return <View key={position} style={styles.day} />;
            const selected = !!startsOn && day >= startsOn && day <= endsOn;
            const disabled = day < first || day > last;
            return (
              <Touchable
                key={day}
                aria-label={formatDay(day, { weekday: 'long', day: 'numeric', month: 'long' })}
                {...selectedState(selected)}
                disabled={disabled}
                onPress={() => choose(day)}
                style={[styles.day, selected && styles.selected, disabled && styles.disabled]}
              >
                <Text style={[text.body, selected && styles.selectedText]}>{Number(day.slice(8))}</Text>
              </Touchable>
            );
          })}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center' },
  month: { ...text.heading, flex: 1 },
  arrow: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  week: { flexDirection: 'row', gap: 2, marginBottom: 2 },
  weekday: { ...text.small, flex: 1, textAlign: 'center', fontWeight: '600' },
  day: { flex: 1, height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: bento.innerRadius },
  selected: { backgroundColor: colors.primary },
  selectedText: { color: colors.onPrimary, fontWeight: '700' },
  disabled: { opacity: 0.35 },
});
