import type { InfiniteData, UseInfiniteQueryResult } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { Text } from 'react-native';

import { Button } from '@/components/button';
import { LinkRow } from '@/components/link-row';
import { Notice, QueryView } from '@/components/query-view';
import { tradeIcons } from '@/components/trade-icons';
import { useLanguage } from '@/i18n';
import type { Job } from '@/lib/jobs';
import { useAccount } from '@/lib/session';
import { text } from '@/theme';

import { useJobTexts } from './texts';

/** Un trabajo resumido en una fila que abre su detalle. */
export function JobRow({ job, children }: { job: Job; children: ReactNode }) {
  const texts = useJobTexts();
  const { trades } = useAccount().catalog;
  const [main] = texts.inOrder(job.job_skills);
  const trade = trades.find(({ skills }) => skills.some(({ id }) => id === main?.skill_id));
  return (
    <LinkRow href={{ pathname: '/trabalho', params: { id: job.id } }} icon={tradeIcons[trade?.id ?? '']}>
      <Text style={text.heading}>{texts.title(job)}</Text>
      <Text style={text.body}>{texts.pay(job)}</Text>
      <Text style={text.small}>
        {texts.dates(job)} · {texts.zone(job)}
      </Text>
      {children}
    </LinkRow>
  );
}

type PagedListProps<T> = {
  query: UseInfiniteQueryResult<InfiniteData<T[]>>;
  empty: string;
  children: (item: T) => ReactNode;
};

/** Lista que se pide de a páginas. */
export function PagedList<T>({ query, empty, children }: PagedListProps<T>) {
  const { t } = useLanguage();
  return (
    <QueryView query={query}>
      {({ pages }) => (
        <>
          {pages.flat().map(children)}
          {!pages[0].length && <Notice>{empty}</Notice>}
          {query.hasNextPage && (
            <Button
              kind="plain"
              label={t('common.seeMore')}
              busy={query.isFetchingNextPage}
              onPress={() => query.fetchNextPage()}
            />
          )}
        </>
      )}
    </QueryView>
  );
}
