import Mail from 'lucide-react-native/icons/mail';
import { Text } from 'react-native';

import { useLanguage } from '@/i18n';
import { text } from '@/theme';

import { Button } from './button';
import { LinkRow } from './link-row';
import { Notice } from './query-view';

const address = process.env.EXPO_PUBLIC_SUPPORT_EMAIL;

/** Cómo hablar con quien atiende la app. */
export function SupportRow() {
  const { t } = useLanguage();
  if (!address) return <Notice>{t('support.notConfigured')}</Notice>;
  return (
    <LinkRow href={`mailto:${address}`} icon={Mail}>
      <Text style={text.heading}>{t('support.write')}</Text>
      <Text style={text.small}>{address}</Text>
    </LinkRow>
  );
}

/** Lo mismo, dentro de una hoja. */
export function SupportButton() {
  const { t } = useLanguage();
  if (!address) return <Text style={text.small}>{t('support.notConfigured')}</Text>;
  return <Button kind="plain" label={t('support.write')} href={`mailto:${address}`} />;
}
