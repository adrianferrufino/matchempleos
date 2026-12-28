import { Stack } from 'expo-router';

import { DraftProvider } from '@/lib/draft';

export default function RegistrationLayout() {
  return (
    <DraftProvider>
      <Stack screenOptions={{ headerShown: false }} />
    </DraftProvider>
  );
}
