import { useState, type ReactNode } from 'react';

import { FormScreen } from '@/components/form-screen';
import { useLanguage } from '@/i18n';
import type { Role } from '@/lib/profile';
import { checkSection, type Section } from '@/lib/sections';

import { Availability } from './availability';
import { Basics } from './basics';
import { Skills } from './skills';
import type { SectionProps } from './types';
import { Zone } from './zone';

const fields: Record<Section, (props: SectionProps) => ReactNode> = {
  dados: Basics,
  habilidades: Skills,
  regiao: Zone,
  disponibilidade: Availability,
};

function titleOf(section: Section, role: Role) {
  return section === 'regiao' && role === 'employer' ? 'profile.employerZone' : (`sections.${section}` as const);
}

type SectionFormProps = Omit<SectionProps, 'problems'> & {
  section: Section;
  progress?: string;
  submitLabel: string;
  terms?: ReactNode;
  /** Se llama solo si no falta nada. */
  onSubmit: () => void | Promise<void>;
};

/** Una parte del perfil. Se usa igual al registrarse y al editar. */
export function SectionForm({ section, progress, submitLabel, terms, onSubmit, ...props }: SectionFormProps) {
  const { t } = useLanguage();
  const [tried, setTried] = useState(false);
  const Fields = fields[section];
  const problems = checkSection(section, props.profile);

  const submit = () => {
    setTried(true);
    if (!Object.keys(problems).length) return onSubmit();
  };

  return (
    <FormScreen
      title={t(titleOf(section, props.profile.role))}
      progress={progress}
      submitLabel={submitLabel}
      terms={terms}
      onSubmit={submit}
    >
      <Fields {...props} problems={tried ? problems : {}} />
    </FormScreen>
  );
}
