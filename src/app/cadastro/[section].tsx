import { Redirect, router, useLocalSearchParams } from 'expo-router';
import type { Metadata } from 'expo-router/server';
import { Text } from 'react-native';

import { LegalLinks } from '@/components/legal-links';
import { SectionForm } from '@/components/profile/section-form';
import { LoadingScreen } from '@/components/screen';
import { useLanguage } from '@/i18n';
import { pt } from '@/i18n/pt';
import { useDraft } from '@/lib/draft';
import { saveProfile } from '@/lib/profile';
import { sectionsByRole, type Section } from '@/lib/sections';
import { useSession } from '@/lib/session';
import { text } from '@/theme';

/** Lo que acepta al terminar el registro. La fecha queda en `profiles.created_at`. */
function Consent() {
  const { t } = useLanguage();
  return (
    <>
      <Text style={text.small}>{t('legal.consent')}</Text>
      <LegalLinks />
    </>
  );
}

export function generateStaticParams() {
  return sectionsByRole.worker.map((section) => ({ section }));
}

export function generateMetadata(): Metadata {
  return { title: pt.auth.signUp };
}

export default function RegistrationSectionScreen() {
  const { t } = useLanguage();
  const { section } = useLocalSearchParams<{ section: Section }>();
  const { session, setProfile } = useSession();
  const { draft, setDraft } = useDraft();
  if (session.status !== 'needsProfile') return <LoadingScreen />;

  const sections = draft ? sectionsByRole[draft.role] : [];
  const index = sections.indexOf(section);
  // Al recargar la página se pierde lo escrito, así que se empieza de nuevo.
  if (!draft || index < 0) return <Redirect href="/cadastro" />;

  const next = sections[index + 1];
  const finish = async () => setProfile(await saveProfile(draft));

  return (
    <SectionForm
      section={section}
      profile={draft}
      catalog={session.catalog}
      onChange={(changes) => setDraft({ ...draft, ...changes })}
      progress={t('common.step', { current: index + 2, total: sections.length + 1 })}
      submitLabel={t(next ? 'common.continue' : 'profile.finish')}
      terms={!next && <Consent />}
      onSubmit={next ? () => router.push(`/cadastro/${next}`) : finish}
    />
  );
}
