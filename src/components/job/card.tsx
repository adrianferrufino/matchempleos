import CalendarDays from 'lucide-react-native/icons/calendar-days';
import Clock from 'lucide-react-native/icons/clock';
import MapPin from 'lucide-react-native/icons/map-pin';
import type { ComponentType, PropsWithChildren, ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { HeroShapes } from '@/components/mosaic';
import { ReputationLine } from '@/components/reputation';
import type { Job } from '@/lib/jobs';
import type { Reputation } from '@/lib/ratings';
import { bento, colors, spacing, text } from '@/theme';

import { useJobTexts } from './texts';

type CellProps = {
  icon: ComponentType<{ color: string; size: number }>;
  color?: string;
  title: string;
  detail?: string | null;
};

/** Celda con un dato. */
export function Cell({ icon: Icon, color = colors.primary, title, detail }: CellProps) {
  return (
    <View style={styles.cell}>
      <Icon color={color} size={20} />
      <Text style={text.heading}>{title}</Text>
      {!!detail && <Text style={styles.detail}>{detail}</Text>}
    </View>
  );
}

type JobCardProps = PropsWithChildren<{
  job: Job;
  /** 1 si el trabajo es el tema de la pantalla. */
  headingLevel?: 1 | 2;
  /** Quién contrata, y qué se sabe de sus trabajos anteriores. */
  by?: string | null;
  reputation?: Reputation | null;
  /** Qué tan lejos queda. */
  distance?: string;
  /** Celda que cambia según quién mira. */
  cell?: ReactNode;
}>;

/**
 * Un trabajo con sus condiciones, en un mosaico propio. La misma tarjeta se desliza, se revisa y se consulta.
 * Dentro van las razones: qué se pide y, si alguien lo compara con su perfil, qué combina.
 */
export function JobCard({ job, headingLevel = 2, by, reputation = null, distance, cell, children }: JobCardProps) {
  const texts = useJobTexts();
  const total = texts.total(job);
  return (
    <View style={styles.card}>
      <View style={styles.main}>
        <HeroShapes />
        <View style={[styles.beside, styles.heading]}>
          <Text role="heading" aria-level={headingLevel} style={styles.title}>
            {texts.title(job)}
          </Text>
          {!!by && <Text style={styles.by}>{by}</Text>}
          <ReputationLine value={reputation} onColor />
        </View>
        <View style={styles.beside}>
          <Text style={styles.pay}>{texts.pay(job)}</Text>
          {total && <Text style={styles.by}>{total}</Text>}
        </View>
      </View>
      <View style={styles.cells}>
        <Cell icon={CalendarDays} title={texts.dates(job)} detail={texts.days(job)} />
        <Cell icon={Clock} title={texts.hours(job)} detail={texts.hoursPerDay(job)} />
        <Cell icon={MapPin} title={texts.zone(job)} detail={distance} />
        {cell}
      </View>
      <View style={styles.reasons}>{children}</View>
      {!!job.details && <Text style={[text.body, styles.text]}>{job.details}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { gap: spacing.s, padding: spacing.s, borderRadius: bento.radius, backgroundColor: colors.surface },
  main: {
    minHeight: bento.row * 1.5,
    justifyContent: 'space-between',
    gap: spacing.m,
    padding: bento.padding,
    borderRadius: bento.radius - spacing.s,
    overflow: 'hidden',
    backgroundColor: colors.primary,
  },
  beside: { width: '78%' }, // Deja libre el lugar de las figuras.
  heading: { gap: spacing.xs },
  title: { ...text.title, color: colors.onPrimary },
  by: { ...text.body, color: colors.onPrimaryMuted },
  pay: { ...text.title, color: colors.onPrimary },
  cells: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.s },
  cell: {
    flexGrow: 1,
    flexBasis: 120, // Dos por fila desde los teléfonos más angostos.
    gap: spacing.xs,
    padding: 12,
    borderRadius: bento.radius - spacing.s,
    backgroundColor: colors.background,
  },
  detail: { ...text.small, lineHeight: 19 },
  reasons: { gap: spacing.s, padding: spacing.s },
  text: { padding: spacing.s },
});
