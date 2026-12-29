import Handshake from 'lucide-react-native/icons/handshake';
import MessageCircle from 'lucide-react-native/icons/message-circle';
import { Text } from 'react-native';

import { LinkRow } from '@/components/link-row';
import type { ActiveDeal } from '@/lib/jobs';
import { text } from '@/theme';

import { useDealTexts } from './texts';

/** Lleva de un trabajo a su negociación. */
export function DealLink({ deal }: { deal: ActiveDeal }) {
  const texts = useDealTexts();
  return (
    <LinkRow
      href={{ pathname: '/negociacao', params: { id: deal.id } }}
      icon={deal.status === 'agreed' ? Handshake : MessageCircle}
    >
      <Text style={text.heading}>{texts.title(deal)}</Text>
    </LinkRow>
  );
}
