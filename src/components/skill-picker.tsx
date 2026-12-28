import ChevronDown from 'lucide-react-native/icons/chevron-down';
import ChevronUp from 'lucide-react-native/icons/chevron-up';
import { useState, type ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { useLanguage } from '@/i18n';
import { levels, type Level, type Trade } from '@/lib/profile';
import { bento, colors, spacing, text } from '@/theme';

import { Choice } from './choice';
import { Touchable } from './touchable';
import { tradeIcons } from './trade-icons';

type SkillPickerProps = {
  trades: Trade[];
  chosen: string[];
  onToggle: (skillId: string) => void;
  /** Lo que se pregunta de cada servicio elegido. */
  children: (skillId: string, name: string) => ReactNode;
};

function TradeSkills({ trade, chosen, onToggle, children }: Omit<SkillPickerProps, 'trades'> & { trade: Trade }) {
  const { language, t } = useLanguage();
  const count = trade.skills.filter(({ id }) => chosen.includes(id)).length;
  const [open, setOpen] = useState(count > 0);
  const Icon = tradeIcons[trade.id];
  const Chevron = open ? ChevronUp : ChevronDown;

  return (
    <View style={styles.trade}>
      <Touchable aria-expanded={open} onPress={() => setOpen(!open)} style={styles.header}>
        {Icon && <Icon color={colors.primary} size={24} />}
        <View style={styles.headerTexts}>
          <Text style={text.heading}>{trade[`name_${language}`]}</Text>
          {count > 0 && <Text style={text.small}>{t('profile.chosen', { count })}</Text>}
        </View>
        <Chevron color={colors.textMuted} size={22} />
      </Touchable>
      {open &&
        trade.skills.map((skill) => {
          const name = skill[`name_${language}`];
          const selected = chosen.includes(skill.id);
          return (
            <View key={skill.id} style={styles.skill}>
              <Choice label={name} selected={selected} onPress={() => onToggle(skill.id)} />
              {selected && <View style={styles.questions}>{children(skill.id, name)}</View>}
            </View>
          );
        })}
    </View>
  );
}

/** Los servicios del catálogo, agrupados por rubro. */
export function SkillPicker({ trades, ...props }: SkillPickerProps) {
  return trades.map((trade) => <TradeSkills key={trade.id} trade={trade} {...props} />);
}

type LevelChoicesProps = {
  skill: string;
  level: Level | null;
  /** Qué quiere decir cada nivel para quien elige. */
  describe: (level: Level) => string;
  onChange: (level: Level) => void;
};

export function LevelChoices({ skill, level, describe, onChange }: LevelChoicesProps) {
  const { t } = useLanguage();
  return (
    <View role="group" aria-label={t('profile.levelOf', { skill })} style={styles.skill}>
      {levels.map((option) => (
        <Choice
          key={option}
          label={t(`levels.${option}`)}
          detail={describe(option)}
          selected={level === option}
          onPress={() => onChange(option)}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  trade: { gap: spacing.s },
  header: { minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: 12 },
  headerTexts: { flex: 1 },
  skill: { gap: spacing.s },
  questions: {
    gap: 12,
    marginLeft: spacing.m,
    paddingLeft: 12,
    borderLeftWidth: 3,
    borderLeftColor: colors.primary,
    borderRadius: bento.innerRadius / 4,
  },
});
