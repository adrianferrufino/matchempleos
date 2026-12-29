import { useState, type PropsWithChildren, type ReactNode } from 'react';
import { Text } from 'react-native';

import type { TranslationKey } from '@/i18n';
import { text } from '@/theme';

import { Button } from './button';
import { Panel, ProblemText, SaveProblem } from './form';
import { Screen } from './screen';
import { BackButton, LanguageButton, TopBar } from './top-bar';

type FormScreenProps = PropsWithChildren<{
  title: string;
  /** Va encima del título: en qué paso está. */
  progress?: string;
  submitLabel: string;
  /** Lo que se acepta al enviar. Va junto al botón. */
  terms?: ReactNode;
  /** Lo que hay que corregir antes de enviar. */
  problem?: string | null;
  /** Qué decir si eso ya no se puede hacer, o si no se sabe por qué falló. */
  gone?: TranslationKey;
  failed?: TranslationKey;
  /** Si no se pudo guardar, falla con el error del servidor. */
  onSubmit: () => void | Promise<void>;
}>;

/** Pantalla con una hoja para llenar y su botón siempre a la vista. */
export function FormScreen(props: FormScreenProps) {
  const { title, progress, submitLabel, terms, problem, gone, failed, onSubmit, children } = props;
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  const submit = async () => {
    setBusy(true);
    setError(null);
    try {
      await onSubmit();
    } catch (cause) {
      setError(cause as Error);
    }
    setBusy(false);
  };

  return (
    <Screen
      narrow
      title={title}
      footer={
        <>
          {problem ? <ProblemText>{problem}</ProblemText> : <SaveProblem error={error} gone={gone} failed={failed} />}
          {terms}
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
        {children}
      </Panel>
    </Screen>
  );
}
