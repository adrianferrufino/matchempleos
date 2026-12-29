import type { Metadata } from 'expo-router/server';

import { LegalScreen } from '@/components/legal-screen';
import { rules } from '@/i18n/legal';

export function generateMetadata(): Metadata {
  return { title: rules.pt.title };
}

export default function RulesScreen() {
  return <LegalScreen page={rules} />;
}
