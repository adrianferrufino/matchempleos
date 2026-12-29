import { Text } from 'react-native';

import { LinkRow } from '@/components/link-row';
import { isFinished, type JobDeal } from '@/lib/jobs';
import { text } from '@/theme';

import { dealIcons } from './icons';
import { useDealTexts } from './texts';

/** Lleva de un trabajo a su negociación. */
export function DealLink({ deal }: { deal: JobDeal }) {
  const texts = useDealTexts();
  return (
    <LinkRow
      href={{ pathname: '/negociacao', params: { id: deal.id } }}
      icon={dealIcons[isFinished(deal) ? 'finished' : deal.status]}
    >
      <Text style={text.heading}>{texts.title(deal)}</Text>
    </LinkRow>
  );
}
