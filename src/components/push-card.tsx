import { useMutation } from '@tanstack/react-query';
import { Text } from 'react-native';

import { useLanguage } from '@/i18n';
import { checkIn } from '@/lib/check-in';
import { onSettled } from '@/lib/jobs';
import { usePush } from '@/lib/push';
import { text } from '@/theme';

import { Button } from './button';
import { Panel } from './form';

/** Invita a activar los avisos del teléfono. Desaparece cuando ya están activados o si no se pueden recibir. */
export function PushCard() {
  const { language, t } = useLanguage();
  const push = usePush();
  const { mutate, isPending } = useMutation({
    mutationFn: async () => {
      await push?.turnOn();
      await checkIn(language);
    },
    onSettled,
  });
  if (!push || push.granted) return null;
  return (
    <Panel>
      <Text role="heading" aria-level={2} style={text.heading}>
        {t('push.title')}
      </Text>
      <Text style={text.body}>{t(push.canAskAgain ? 'push.text' : 'push.blocked')}</Text>
      <Button label={t(push.canAskAgain ? 'push.turnOn' : 'push.settings')} busy={isPending} onPress={() => mutate()} />
    </Panel>
  );
}
