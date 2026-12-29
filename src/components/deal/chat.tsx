import { useLayoutEffect, useRef, type ComponentRef } from 'react';
import {
  StyleSheet,
  Text,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  type ScrollView,
} from 'react-native';

import { Button } from '@/components/button';
import { useJobTexts } from '@/components/job/texts';
import { LinkRow } from '@/components/link-row';
import { Notice, QueryView } from '@/components/query-view';
import { ReportLink } from '@/components/report-link';
import { Screen } from '@/components/screen';
import { BackButton } from '@/components/top-bar';
import { useLanguage } from '@/i18n';
import { termsOf, useDeal, useMessages, useReadNotices, type Deal } from '@/lib/deals';
import { useAccount } from '@/lib/session';
import { colors, spacing, text } from '@/theme';

import { Composer } from './composer';
import { Log, Remark } from './log';
import { NextSteps } from './next-steps';
import { DealRatings } from './ratings';
import { useDealTexts } from './texts';

const NEAR = 60;

/** Mantiene a la vista el final de la conversación, salvo que la persona haya subido a leer lo anterior. */
function useFollowEnd() {
  const list = useRef<ComponentRef<typeof ScrollView>>(null);
  const follows = useRef(true);
  const position = useRef(0);
  const follow = () => {
    if (follows.current) list.current?.scrollToEnd({ animated: false });
  };
  return {
    follow,
    /** Vuelve al final aunque la persona haya subido. */
    goToEnd: () => {
      follows.current = true;
      follow();
    },
    scroll: {
      ref: list,
      onLayout: follow, // Al abrirse el teclado queda menos lugar.
      onContentSizeChange: follow,
      scrollEventThrottle: 16,
      onScroll: ({ nativeEvent }: NativeSyntheticEvent<NativeScrollEvent>) => {
        const { contentOffset, contentSize, layoutMeasurement } = nativeEvent;
        const isNearEnd = contentSize.height - layoutMeasurement.height - contentOffset.y < NEAR;
        // Si está lejos pero no subió, es que la conversación creció.
        if (isNearEnd || contentOffset.y < position.current) follows.current = isNearEnd;
        position.current = contentOffset.y;
      },
    },
  };
}

/** Con quién se negocia, y en qué quedaron hasta ahora. */
function Header({ deal }: { deal?: Deal | null }) {
  const { t } = useLanguage();
  const texts = useJobTexts();
  const dealTexts = useDealTexts();
  const { role } = useAccount().profile;
  const otherId = role === 'worker' ? deal?.employer_id : deal?.worker_id;
  const terms = deal && termsOf(deal.jobs, deal.proposals);
  return (
    <View style={styles.header}>
      <View style={styles.title}>
        <BackButton />
        <View style={styles.names}>
          <Text role="heading" aria-level={1} style={styles.name}>
            {deal ? t('deals.with', { name: dealTexts.nameOf(deal) }) : t('deals.title')}
          </Text>
          {deal && <Text style={text.small}>{texts.title(deal.jobs)}</Text>}
        </View>
        {deal && (
          <ReportLink
            target="negotiation"
            id={deal.id}
            personId={deal.other_name ? otherId : undefined} // Si borró su cuenta, no hay a quién bloquear.
            iconOnly
          />
        )}
      </View>
      {deal && terms && (
        <LinkRow href={{ pathname: '/condicoes', params: { id: deal.id } }}>
          <Text style={styles.state}>{dealTexts.state(deal)}</Text>
          <Text style={text.small}>
            {texts.pay(terms)} · {texts.dates(terms)}
          </Text>
        </LinkRow>
      )}
    </View>
  );
}

function Conversation({ deal, follow }: { deal: Deal; follow: () => void }) {
  const { t } = useLanguage();
  const texts = useDealTexts();
  const messages = useMessages(deal.id);
  const pending = texts.deadline(deal) ?? texts.rating(deal);
  useReadNotices(deal.id);
  // Un mensaje nuevo puede no cambiar el alto: si hay más de una página, el más viejo sale de la lista.
  useLayoutEffect(follow);
  return (
    <QueryView query={messages}>
      {({ pages }) => (
        <>
          {messages.hasNextPage && (
            <Button
              kind="plain"
              label={t('chat.older')}
              busy={messages.isFetchingNextPage}
              onPress={() => messages.fetchNextPage()}
            />
          )}
          {deal.status === 'open' && <Remark>{t('chat.hint')}</Remark>}
          <Log deal={deal} messages={pages.flat().reverse()} />
          <DealRatings deal={deal} />
          {pending && <Remark>{pending}</Remark>}
        </>
      )}
    </QueryView>
  );
}

export function Chat({ id }: { id: string }) {
  const { t } = useLanguage();
  const query = useDeal(id);
  const deal = query.data;
  const { follow, goToEnd, scroll } = useFollowEnd();
  return (
    <Screen
      narrow
      title={t('deals.title')}
      header={<Header deal={deal} />}
      footer={
        deal && (
          <View style={styles.footer}>
            <NextSteps deal={deal} />
            {deal.status !== 'ended' && <Composer dealId={deal.id} onSend={goToEnd} />}
          </View>
        )
      }
      scroll={scroll}
    >
      <QueryView query={query}>
        {(found) => (found ? <Conversation deal={found} follow={follow} /> : <Notice>{t('deals.gone')}</Notice>)}
      </QueryView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { gap: spacing.s, paddingTop: spacing.s }, // Así la flecha queda a la misma altura que en las demás pantallas.
  title: { minHeight: 48, flexDirection: 'row', alignItems: 'center' },
  names: { flex: 1 },
  name: { ...text.heading, fontSize: 18, lineHeight: 24 },
  state: { ...text.heading, color: colors.primary },
  footer: { gap: spacing.s },
});
