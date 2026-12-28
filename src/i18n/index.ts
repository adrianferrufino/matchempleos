import '@/lib/local-storage';

import { getLocales } from 'expo-localization';
import { I18n, type TranslateOptions } from 'i18n-js';
import { useSyncExternalStore } from 'react';

import { es } from './es';
import { pt, type Translations } from './pt';

export type Language = 'pt' | 'es';

type Plural = { one: string; other: string };
type KeyPath<T> = {
  [K in keyof T & string]: T[K] extends string | Plural ? K : `${K}.${KeyPath<T[K]>}`;
}[keyof T & string];
export type TranslationKey = KeyPath<Translations>;

const STORAGE_KEY = 'language';
const DEFAULT_LANGUAGE: Language = 'pt';

const i18n = new I18n({ pt, es });
const listeners = new Set<() => void>();
let current: Language | undefined;

function isLanguage(value: string | null): value is Language {
  return value === 'pt' || value === 'es';
}

/** Manda la elección guardada; luego, el primer idioma del dispositivo que tengamos; si no, portugués. */
export function pickLanguage(saved: string | null, deviceLanguages: (string | null)[]): Language {
  return [saved, ...deviceLanguages].find(isLanguage) ?? DEFAULT_LANGUAGE;
}

function readSaved() {
  try {
    return localStorage.getItem(STORAGE_KEY);
  } catch {
    return null; // El navegador puede tener bloqueado el almacenamiento.
  }
}

function getLanguage(): Language {
  current ??= pickLanguage(
    readSaved(),
    getLocales().map((locale) => locale.languageCode),
  );
  return current;
}

export function setLanguage(language: Language) {
  current = language;
  try {
    localStorage.setItem(STORAGE_KEY, language);
  } catch {
    // Almacenamiento bloqueado: el cambio vale solo hasta cerrar la página.
  }
  listeners.forEach((notify) => notify());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useLanguage() {
  // El HTML de la web se genera en portugués; al cargar, React pasa al idioma de la persona.
  const language = useSyncExternalStore(subscribe, getLanguage, () => DEFAULT_LANGUAGE);
  const t = (key: TranslationKey, options?: TranslateOptions) =>
    i18n.t(key, { ...options, locale: language });
  return { language, t };
}
