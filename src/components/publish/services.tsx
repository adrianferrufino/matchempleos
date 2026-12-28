import { StyleSheet, Text, View } from 'react-native';

import { Choice } from '@/components/choice';
import { ProblemText } from '@/components/form';
import { useJobTexts } from '@/components/job/texts';
import { LevelChoices, SkillPicker } from '@/components/skill-picker';
import { useLanguage } from '@/i18n';
import type { JobDraft } from '@/lib/job-draft';
import { useAccount } from '@/lib/session';
import { spacing, text } from '@/theme';

import type { StepProps } from './types';

type DraftSkill = JobDraft['job_skills'][number];

export function Services({ draft: { job_skills: asked }, onChange, problems }: StepProps) {
  const { t } = useLanguage();
  const { skillName } = useJobTexts();
  const { trades } = useAccount().catalog;
  const withoutLevel = asked.filter(({ level }) => !level).map(({ skill_id }) => skillName(skill_id));

  const toggle = (id: string) => {
    const others = asked.filter(({ skill_id }) => skill_id !== id);
    const added = { skill_id: id, level: null, required: true };
    onChange({ job_skills: others.length === asked.length ? [...asked, added] : others });
  };
  const edit = (id: string, changes: Partial<DraftSkill>) =>
    onChange({ job_skills: asked.map((skill) => (skill.skill_id === id ? { ...skill, ...changes } : skill)) });

  return (
    <>
      <Text style={text.body}>{t('publish.servicesHint')}</Text>
      <SkillPicker trades={trades} chosen={asked.map(({ skill_id }) => skill_id)} onToggle={toggle}>
        {(id, name) => {
          const skill = asked.find(({ skill_id }) => skill_id === id);
          if (!skill) return null;
          return (
            <>
              <LevelChoices
                skill={name}
                level={skill.level}
                describe={(level) => t(`publish.${level}Text`)}
                onChange={(level) => edit(id, { level })}
              />
              <View role="group" aria-label={t('publish.importance', { skill: name })} style={styles.importance}>
                {[true, false].map((required) => (
                  <Choice
                    key={String(required)}
                    label={t(required ? 'publish.required' : 'publish.optional')}
                    selected={skill.required === required}
                    onPress={() => edit(id, { required })}
                  />
                ))}
              </View>
            </>
          );
        }}
      </SkillPicker>
      <ProblemText>{problems.job_skills && t(problems.job_skills, { skills: withoutLevel.join(', ') })}</ProblemText>
    </>
  );
}

const styles = StyleSheet.create({
  importance: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.s },
});
