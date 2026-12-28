import { Redirect, router, useLocalSearchParams } from 'expo-router';
import type { Metadata } from 'expo-router/server';

import { SectionForm } from '@/components/profile/section-form';
import { LoadingScreen } from '@/components/screen';
import { useLanguage } from '@/i18n';
import { pt } from '@/i18n/pt';
import { useDraft } from '@/lib/draft';
import { saveProfile } from '@/lib/profile';
import { sectionsByRole, type Section } from '@/lib/sections';
import { useSession } from '@/lib/session';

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
  const finish = async () => {
    const saved = await saveProfile(draft);
    if (saved) setProfile(saved);
    return !!saved;
  };

  return (
    <SectionForm
      section={section}
      profile={draft}
      catalog={session.catalog}
      onChange={(changes) => setDraft({ ...draft, ...changes })}
      progress={t('common.step', { current: index + 2, total: sections.length + 1 })}
      submitLabel={t(next ? 'common.continue' : 'profile.finish')}
      onSubmit={next ? () => router.push(`/cadastro/${next}`) : finish}
    />
  );
}
