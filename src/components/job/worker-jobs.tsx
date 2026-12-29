import { useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/button';
import { useDealTexts } from '@/components/deal/texts';
import { SaveProblem } from '@/components/form';
import { Loading, Notice, QueryView } from '@/components/query-view';
import { Screen } from '@/components/screen';
import { Segments } from '@/components/segments';
import { TabBar } from '@/components/tab-bar';
import { LanguageButton, TopBar } from '@/components/top-bar';
import { useLanguage } from '@/i18n';
import {
  activeDeal,
  endOf,
  useAnswered,
  useDecide,
  useOffers,
  type Decision,
  type Offer,
  type OfferList,
} from '@/lib/jobs';
import { bento, colors, spacing, text } from '@/theme';

import { AnswerButtons } from './answer';
import { JobRow, PagedList } from './lists';
import { OfferCard } from './offer';
import { SwipeCard, type SwipeHandle } from './swipe-card';
import { useJobTexts } from './texts';

function OfferRow({ offer }: { offer: Offer }) {
  const { t } = useLanguage();
  const dealTexts = useDealTexts();
  const deal = activeDeal(offer);
  const state = () => {
    if (deal) return { label: dealTexts.title(deal), color: colors.primary };
    if (!offer.open) return { label: t(endOf(offer)), color: colors.textMuted };
    if (offer.status === 'interested') return { label: t('offers.marked'), color: colors.primary };
    if (offer.compatible) return { label: t('fit.score', { score: offer.score }), color: colors.primary };
    return { label: t('offers.missing'), color: colors.danger };
  };
  const { label, color } = state();
  return (
    <JobRow job={offer}>
      <Text style={[styles.state, { color }]}>{label}</Text>
    </JobRow>
  );
}

/** La última respuesta, por si fue sin querer. */
function LastAnswer({ decision: { offer, status }, onUndo }: { decision: Decision; onUndo: () => void }) {
  const { t } = useLanguage();
  const job = useJobTexts().title(offer);
  return (
    <View style={styles.last}>
      <Text role="status" style={styles.lastText}>
        {t(status === 'interested' ? 'offers.sent' : 'offers.dismissed', { job })}
      </Text>
      <Button kind="plain" label={t('common.undo')} onPress={onUndo} />
    </View>
  );
}

/** De los trabajos sin respuesta, el que se mira y el que se asoma debajo. */
function useDeck(offers: Offer[]) {
  const answered = useAnswered();
  const [topId, setTopId] = useState<string>();
  const cards = offers.filter(({ id }) => !answered.includes(id));
  // La tarjeta que se está mirando no cambia aunque llegue otra mejor.
  const top = cards.find(({ id }) => id === topId) ?? cards[0];
  if (top && top.id !== topId) setTopId(top.id);
  const next = cards.find((card) => card !== top);
  return { cards: [top, next].filter((card) => card !== undefined), putOnTop: setTopId };
}

/** Los trabajos para un profesional: los que combinan, en tarjetas, y las listas completas. */
export function WorkerJobs() {
  const { t } = useLanguage();
  const [list, setList] = useState<OfferList>('suggested');
  const offers = useOffers(list);
  const inCards = list === 'suggested';
  const { cards, putOnTop } = useDeck(inCards ? (offers.data?.pages.flat() ?? []) : []);
  const top = useRef<SwipeHandle>(null);

  const decide = useDecide();
  const last = !decide.isError && decide.variables?.status !== 'pending' ? decide.variables : null;
  const undo = ({ offer }: Decision) =>
    decide.mutate({ offer, status: 'pending' }, { onSuccess: () => putOnTop(offer.id) });

  return (
    <Screen
      narrow
      title={t('tabs.jobs')}
      bar={<TabBar />}
      footer={cards.length > 0 && <AnswerButtons onAnswer={(answer) => top.current?.leave(answer)} />}
    >
      <TopBar>
        <Text role="heading" aria-level={1} style={text.title}>
          {t('tabs.jobs')}
        </Text>
        <LanguageButton />
      </TopBar>
      <Segments
        value={list}
        onChange={setList}
        options={[
          { value: 'suggested', label: t('offers.suggested') },
          { value: 'all', label: t('offers.all') },
          { value: 'interested', label: t('offers.interested') },
        ]}
      />

      {inCards ? (
        <>
          <SaveProblem error={decide.error} gone="job.gone" />
          {last && <LastAnswer decision={last} onUndo={() => undo(last)} />}
          <QueryView query={offers}>
            {() => {
              if (cards.length) {
                return (
                  <>
                    <View>
                      {cards.map((offer, index) => (
                        <SwipeCard
                          key={offer.id}
                          ref={index === 0 ? top : undefined}
                          covered={index > 0}
                          onLeave={(answer) => decide.mutate({ offer, status: answer })}
                        >
                          <OfferCard offer={offer} />
                        </SwipeCard>
                      ))}
                    </View>
                    <View style={styles.details}>
                      <Button
                        kind="plain"
                        label={t('offers.details')}
                        href={{ pathname: '/trabalho', params: { id: cards[0].id } }}
                      />
                    </View>
                  </>
                );
              }
              // Puede haber más en el servidor que las que ya se pidieron.
              const isWaiting = decide.isPending || offers.isFetching;
              return isWaiting ? <Loading /> : <Notice>{t('offers.noneSuggested')}</Notice>;
            }}
          </QueryView>
        </>
      ) : (
        <PagedList query={offers} empty={t(list === 'all' ? 'offers.noneAll' : 'offers.noneInterested')}>
          {(offer) => <OfferRow key={offer.id} offer={offer} />}
        </PagedList>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  state: { ...text.small, fontWeight: '700' },
  last: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: spacing.s,
    paddingLeft: spacing.m,
    padding: spacing.xs,
    borderRadius: bento.radius - spacing.s,
    backgroundColor: colors.sheet,
  },
  lastText: { ...text.body, flexGrow: 1, flexShrink: 1, flexBasis: 120 },
  details: { marginTop: spacing.s },
});
