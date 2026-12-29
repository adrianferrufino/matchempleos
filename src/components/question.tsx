import type { UseMutationResult } from '@tanstack/react-query';
import { useEffect, useRef, type ComponentRef } from 'react';
import { Platform, Text } from 'react-native';

import { useLanguage, type TranslationKey } from '@/i18n';
import { text } from '@/theme';

import { Button } from './button';
import { Panel, SaveProblem } from './form';

type QuestionProps<T> = {
  children: string;
  confirmLabel: string;
  /** Lo que se hace si dice que sí, y con qué. */
  mutation: UseMutationResult<void, Error, T>;
  id: T;
  /** Qué decir si no se sabe por qué falló. */
  failed?: TranslationKey;
  /** Se llama al terminar y también si se arrepiente. */
  onDone: () => void;
};

/** Pregunta antes de algo que no se puede deshacer. */
export function Question<T>({ children, confirmLabel, mutation, id, failed, onDone }: QuestionProps<T>) {
  const { t } = useLanguage();
  const { mutate, isPending, error } = mutation;
  const question = useRef<ComponentRef<typeof Text>>(null);

  // En la web, el teclado pasa a la pregunta y al cerrarla vuelve al botón que la abrió.
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const opener = document.activeElement as HTMLElement | null;
    question.current?.focus();
    return () => opener?.focus();
  }, []);

  return (
    <Panel>
      <Text ref={question} role="alert" tabIndex={-1} style={text.body}>
        {children}
      </Text>
      <SaveProblem error={error} failed={failed} />
      <Button label={confirmLabel} busy={isPending} onPress={() => mutate(id, { onSuccess: onDone })} />
      <Button kind="plain" label={t('common.no')} onPress={onDone} />
    </Panel>
  );
}
