import { Redirect, useLocalSearchParams } from 'expo-router';
import type { Metadata } from 'expo-router/server';
import { useState } from 'react';

import { SectionForm } from '@/components/profile/section-form';
import { LoadingScreen } from '@/components/screen';
import { goBack } from '@/components/top-bar';
import { useLanguage } from '@/i18n';
import { pt } from '@/i18n/pt';
import { saveProfile, type Catalog, type Profile } from '@/lib/profile';
import { sectionsByRole, type Section } from '@/lib/sections';
import { useSession } from '@/lib/session';

export function generateStaticParams() {
  return sectionsByRole.worker.map((section) => ({ section }));
}

export function generateMetadata(): Metadata {
  return { title: pt.common.yourProfile };
}

function Editor({ section, saved, catalog }: { section: Section; saved: Profile; catalog: Catalog }) {
  const { t } = useLanguage();
  const { setProfile } = useSession();
  const [draft, setDraft] = useState(saved);

  const save = async () => {
    const profile = await saveProfile(draft);
    if (!profile) return false;
    setProfile(profile);
    goBack('/perfil'); // Se puede llegar desde el perfil o desde un trabajo al que le falta algo.
    return true;
  };

  return (
    <SectionForm
      section={section}
      profile={draft}
      catalog={catalog}
      onChange={(changes) => setDraft({ ...draft, ...changes })}
      submitLabel={t('common.save')}
      onSubmit={save}
    />
  );
}

export default function EditSectionScreen() {
  const { section } = useLocalSearchParams<{ section: Section }>();
  const { session } = useSession();
  if (session.status !== 'ready') return <LoadingScreen />;
  const { catalog, profile } = session;
  if (!sectionsByRole[profile.role].includes(section)) return <Redirect href="/perfil" />;
  return <Editor section={section} saved={profile} catalog={catalog} />;
}
