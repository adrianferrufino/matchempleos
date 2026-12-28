import { Text } from 'react-native';

import { ProblemText } from '@/components/form';
import { LevelChoices, SkillPicker } from '@/components/skill-picker';
import { useLanguage } from '@/i18n';
import { text } from '@/theme';

import type { SectionProps } from './types';

export function Skills({ profile: { skills }, catalog, onChange, problems }: SectionProps) {
  const { language, t } = useLanguage();
  const withoutLevel = catalog.trades
    .flatMap((trade) => trade.skills)
    .filter(({ id }) => skills[id] === null)
    .map((skill) => skill[`name_${language}`]);

  const toggle = (id: string) => {
    const { [id]: removed, ...others } = skills;
    onChange({ skills: removed === undefined ? { ...skills, [id]: null } : others });
  };

  return (
    <>
      <Text style={text.body}>{t('profile.skillsHint')}</Text>
      <SkillPicker trades={catalog.trades} chosen={Object.keys(skills)} onToggle={toggle}>
        {(id, name) => (
          <LevelChoices
            skill={name}
            level={skills[id]}
            describe={(level) => t(`levels.${level}Text`)}
            onChange={(level) => onChange({ skills: { ...skills, [id]: level } })}
          />
        )}
      </SkillPicker>
      <ProblemText>{problems.skills && t(problems.skills, { skills: withoutLevel.join(', ') })}</ProblemText>
    </>
  );
}
