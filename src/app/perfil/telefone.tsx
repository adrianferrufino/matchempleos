import type { Metadata } from 'expo-router/server';
import { useState } from 'react';

import { PhoneField } from '@/components/deal/contact';
import { FormScreen } from '@/components/form-screen';
import { QueryView } from '@/components/query-view';
import { LoadingScreen, Screen } from '@/components/screen';
import { goBack } from '@/components/top-bar';
import { useLanguage } from '@/i18n';
import { pt } from '@/i18n/pt';
import { usePerson, useSavePhone } from '@/lib/deals';
import { useAccount, useSession } from '@/lib/session';
import { parsePhone } from '@/lib/validation';

export function generateMetadata(): Metadata {
  return { title: pt.contact.yourPhone };
}

function PhoneForm({ saved }: { saved: string }) {
  const { t } = useLanguage();
  const { mutateAsync } = useSavePhone(useAccount().userId);
  const [phone, setPhone] = useState(saved);
  const [tried, setTried] = useState(false);

  const save = async () => {
    try {
      await mutateAsync(phone);
    } catch {
      return false;
    }
    goBack('/perfil');
    return true;
  };
  const submit = () => {
    setTried(true);
    if (parsePhone(phone)) return save();
  };

  return (
    <FormScreen title={t('contact.yourPhone')} submitLabel={t('common.save')} onSubmit={submit}>
      <PhoneField
        hint={t('contact.shared')}
        value={phone}
        onChange={setPhone}
        problem={tried && !parsePhone(phone) ? t('contact.phoneInvalid') : undefined}
      />
    </FormScreen>
  );
}

function Phone() {
  const me = usePerson(useAccount().userId);
  if (me.data) return <PhoneForm saved={me.data.phone} />;
  return (
    <Screen narrow>
      <QueryView query={me}>{() => null}</QueryView>
    </Screen>
  );
}

/** El teléfono se pide al negociar. Aquí se corrige. */
export default function PhoneScreen() {
  const { session } = useSession();
  return session.status === 'ready' ? <Phone /> : <LoadingScreen />;
}
