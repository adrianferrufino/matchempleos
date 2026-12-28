import { useState, type ReactNode } from 'react';
import { Text } from 'react-native';

import { Button } from '@/components/button';
import { Panel, ProblemText } from '@/components/form';
import { Screen } from '@/components/screen';
import { BackButton, LanguageButton, TopBar } from '@/components/top-bar';
import { useLanguage } from '@/i18n';
import type { Role } from '@/lib/profile';
import { checkSection, type Section } from '@/lib/sections';
import { text } from '@/theme';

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
  /** Va encima del título: en qué paso está. */
  progress?: string;
  submitLabel: string;
  /** Se llama solo si no falta nada. Devuelve false si no se pudo guardar. */
  onSubmit: () => void | Promise<boolean>;
};

/** Una parte del perfil. Se usa igual al registrarse y al editar. */
export function SectionForm({ section, progress, submitLabel, onSubmit, ...props }: SectionFormProps) {
  const { t } = useLanguage();
  const [tried, setTried] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const Fields = fields[section];
  const problems = checkSection(section, props.profile);
  const title = t(titleOf(section, props.profile.role));

  const submit = async () => {
    setTried(true);
    if (Object.keys(problems).length) return;
    setBusy(true);
    setFailed(false);
    const saved = await onSubmit();
    setFailed(saved === false);
    setBusy(false);
  };

  return (
    <Screen
      narrow
      title={title}
      footer={
        <>
          <ProblemText>{failed ? t('profile.saveFailed') : null}</ProblemText>
          <Button label={submitLabel} busy={busy} onPress={submit} />
        </>
      }
    >
      <TopBar>
        <BackButton />
        <LanguageButton />
      </TopBar>
      <Panel>
        {progress && <Text style={text.small}>{progress}</Text>}
        <Text role="heading" aria-level={1} style={text.title}>
          {title}
        </Text>
        <Fields {...props} problems={tried ? problems : {}} />
      </Panel>
    </Screen>
  );
}
