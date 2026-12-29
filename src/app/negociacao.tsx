import { useLocalSearchParams } from 'expo-router';
import type { Metadata } from 'expo-router/server';

import { Chat } from '@/components/deal/chat';
import { LoadingScreen } from '@/components/screen';
import { pt } from '@/i18n/pt';
import { useSession } from '@/lib/session';

export function generateMetadata(): Metadata {
  return { title: pt.deals.title };
}

/** La conversación entre quien contrata y el profesional que eligió. */
export default function ChatScreen() {
  const { id = '' } = useLocalSearchParams<{ id: string }>();
  const { session } = useSession();
  return session.status === 'ready' ? <Chat id={id} /> : <LoadingScreen />;
}
