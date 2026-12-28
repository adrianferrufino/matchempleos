import type { TranslationKey } from '@/i18n';
import type { Translations } from '@/i18n/pt';

import type { Profile, Role } from './profile';
import { isAdult, parseDate } from './validation';

/** Partes del perfil. Su nombre es también el de la dirección: /cadastro/dados, /perfil/dados. */
export type Section = keyof Translations['sections'];

export const sectionsByRole: Record<Role, Section[]> = {
  worker: ['dados', 'habilidades', 'regiao', 'disponibilidade'],
  employer: ['dados', 'regiao'],
};

/** Texto del problema de cada campo que falta o está mal. */
export type SectionProblems = Partial<Record<keyof Profile, TranslationKey>>;

export function checkSection(section: Section, profile: Profile): SectionProblems {
  const problems: SectionProblems = {};
  switch (section) {
    case 'dados': {
      const birthDate = parseDate(profile.birthDate);
      if (profile.fullName.trim().length < 2) problems.fullName = 'profile.nameMissing';
      if (!birthDate) problems.birthDate = 'profile.birthDateInvalid';
      else if (!isAdult(birthDate)) problems.birthDate = 'profile.underage';
      if (profile.role === 'employer' && profile.kind === 'company' && profile.companyName.trim().length < 2) {
        problems.companyName = 'profile.companyNameMissing';
      }
      break;
    }
    case 'habilidades': {
      const chosen = Object.values(profile.skills);
      if (!chosen.length) problems.skills = 'profile.skillsMissing';
      else if (chosen.includes(null)) problems.skills = 'profile.levelMissing';
      break;
    }
    case 'regiao':
      if (!profile.zoneId) problems.zoneId = 'profile.zoneMissing';
      break;
    case 'disponibilidade':
      if (!profile.availability.length) problems.availability = 'profile.availabilityMissing';
      break;
  }
  return problems;
}
