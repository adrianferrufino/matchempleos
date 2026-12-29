import type { Metadata } from 'expo-router/server';

import { LegalScreen } from '@/components/legal-screen';
import { privacy } from '@/i18n/legal';

export function generateMetadata(): Metadata {
  return { title: privacy.pt.title };
}

export default function PrivacyScreen() {
  return <LegalScreen page={privacy} />;
}
