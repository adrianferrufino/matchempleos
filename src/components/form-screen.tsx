import { useState, type PropsWithChildren } from 'react';
import { Text } from 'react-native';

import { useLanguage } from '@/i18n';
import { text } from '@/theme';

import { Button } from './button';
import { Panel, ProblemText } from './form';
import { Screen } from './screen';
import { BackButton, LanguageButton, TopBar } from './top-bar';

type FormScreenProps = PropsWithChildren<{
  title: string;
  /** Va encima del título: en qué paso está. */
  progress?: string;
  submitLabel: string;
  /** Lo que hay que corregir antes de enviar. */
  problem?: string | null;
  failedText?: string;
  /** Devuelve false si no se pudo guardar. */
  onSubmit: () => void | Promise<boolean>;
}>;

/** Pantalla con una hoja para llenar y su botón siempre a la vista. */
export function FormScreen(props: FormScreenProps) {
  const { title, progress, submitLabel, problem, failedText, onSubmit, children } = props;
  const { t } = useLanguage();
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  const submit = async () => {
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
          <ProblemText>{problem ?? (failed ? (failedText ?? t('common.saveFailed')) : null)}</ProblemText>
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
