import type { Catalog, Profile } from '@/lib/profile';
import type { SectionProblems } from '@/lib/sections';

export type SectionProps = {
  profile: Profile;
  catalog: Catalog;
  onChange: (changes: Partial<Profile>) => void;
  problems: SectionProblems;
};
