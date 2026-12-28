import BrushCleaning from 'lucide-react-native/icons/brush-cleaning';
import ChevronDown from 'lucide-react-native/icons/chevron-down';
import ChevronUp from 'lucide-react-native/icons/chevron-up';
import Hammer from 'lucide-react-native/icons/hammer';
import Utensils from 'lucide-react-native/icons/utensils';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { ProblemText } from '@/components/form';
import { Touchable } from '@/components/touchable';
import { useLanguage } from '@/i18n';
import { levels, type Profile, type Trade } from '@/lib/profile';
import { bento, colors, spacing, text } from '@/theme';

import { Choice } from './choice';
import type { SectionProps } from './types';

const tradeIcons: Record<string, typeof Hammer> = {
  limpeza: BrushCleaning,
  'eventos-e-gastronomia': Utensils,
  'obras-e-reparos': Hammer,
};

type TradeSkillsProps = {
  trade: Trade;
  skills: Profile['skills'];
  onChange: (skills: Profile['skills']) => void;
};

function TradeSkills({ trade, skills, onChange }: TradeSkillsProps) {
  const { language, t } = useLanguage();
  const chosen = trade.skills.filter(({ id }) => id in skills).length;
  const [open, setOpen] = useState(chosen > 0);
  const Icon = tradeIcons[trade.id];
  const Chevron = open ? ChevronUp : ChevronDown;

  const toggle = (id: string) => {
    const { [id]: removed, ...others } = skills;
    onChange(removed === undefined ? { ...skills, [id]: null } : others);
  };

  return (
    <View style={styles.trade}>
      <Touchable aria-expanded={open} onPress={() => setOpen(!open)} style={styles.header}>
        {Icon && <Icon color={colors.primary} size={24} />}
        <View style={styles.headerTexts}>
          <Text style={text.heading}>{trade[`name_${language}`]}</Text>
          {chosen > 0 && <Text style={text.small}>{t('profile.chosen', { count: chosen })}</Text>}
        </View>
        <Chevron color={colors.textMuted} size={22} />
      </Touchable>
      {open &&
        trade.skills.map((skill) => {
          const name = skill[`name_${language}`];
          const level = skills[skill.id];
          return (
            <View key={skill.id} style={styles.skill}>
              <Choice label={name} selected={level !== undefined} onPress={() => toggle(skill.id)} />
              {level !== undefined && (
                <View role="group" aria-label={t('profile.levelOf', { skill: name })} style={styles.levels}>
                  {levels.map((option) => (
                    <Choice
                      key={option}
                      label={t(`levels.${option}`)}
                      detail={t(`levels.${option}Text`)}
                      selected={level === option}
                      onPress={() => onChange({ ...skills, [skill.id]: option })}
                    />
                  ))}
                </View>
              )}
            </View>
          );
        })}
    </View>
  );
}

export function Skills({ profile, catalog, onChange, problems }: SectionProps) {
  const { language, t } = useLanguage();
  const withoutLevel = catalog.trades
    .flatMap(({ skills }) => skills)
    .filter(({ id }) => profile.skills[id] === null)
    .map((skill) => skill[`name_${language}`]);

  return (
    <>
      <Text style={text.body}>{t('profile.skillsHint')}</Text>
      {catalog.trades.map((trade) => (
        <TradeSkills
          key={trade.id}
          trade={trade}
          skills={profile.skills}
          onChange={(skills) => onChange({ skills })}
        />
      ))}
      <ProblemText>{problems.skills && t(problems.skills, { skills: withoutLevel.join(', ') })}</ProblemText>
    </>
  );
}

const styles = StyleSheet.create({
  trade: { gap: spacing.s },
  header: { minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: 12 },
  headerTexts: { flex: 1 },
  skill: { gap: spacing.s },
  levels: {
    gap: spacing.s,
    marginLeft: spacing.m,
    paddingLeft: 12,
    borderLeftWidth: 3,
    borderLeftColor: colors.primary,
    borderRadius: bento.innerRadius / 4,
  },
});
