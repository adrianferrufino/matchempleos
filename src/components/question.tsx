import type { UseMutationResult } from '@tanstack/react-query';
import { Text } from 'react-native';

import { useLanguage, type TranslationKey } from '@/i18n';
import { text } from '@/theme';

import { Button } from './button';
import { Panel, SaveProblem } from './form';

type QuestionProps = {
  children: string;
  confirmLabel: string;
  /** Lo que se hace si dice que sí, y con qué. */
  mutation: UseMutationResult<void, Error, string>;
  id: string;
  /** Qué decir si eso ya no se puede hacer. */
  gone?: TranslationKey;
  /** Se llama al terminar y también si se arrepiente. */
  onDone: () => void;
};

/** Pregunta antes de algo que no se puede deshacer. */
export function Question({ children, confirmLabel, mutation, id, gone, onDone }: QuestionProps) {
  const { t } = useLanguage();
  const { mutate, isPending, error } = mutation;
  return (
    <Panel>
      <Text role="alert" style={text.body}>
        {children}
      </Text>
      <SaveProblem error={error} gone={gone} />
      <Button label={confirmLabel} busy={isPending} onPress={() => mutate(id, { onSuccess: onDone })} />
      <Button kind="plain" label={t('common.no')} onPress={onDone} />
    </Panel>
  );
}
