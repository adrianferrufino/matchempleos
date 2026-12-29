import { Text } from 'react-native';

import { Button } from '@/components/button';
import { DealLink } from '@/components/deal/link';
import { Panel, SaveProblem } from '@/components/form';
import { Notice, QueryView } from '@/components/query-view';
import { ReportLink } from '@/components/report-link';
import { Screen } from '@/components/screen';
import { BackButton, LanguageButton, TopBar } from '@/components/top-bar';
import { useLanguage } from '@/i18n';
import { dealOf, endOf, useDecide, useOffer, type Offer } from '@/lib/jobs';
import { text } from '@/theme';

import { AnswerButtons } from './answer';
import { OfferCard } from './offer';

/** Lo que un profesional puede hacer con un trabajo, según cómo está. */
function OfferActions({ offer, decide }: { offer: Offer; decide: ReturnType<typeof useDecide> }) {
  const { t } = useLanguage();
  const { mutate, isPending } = decide;
  if (!offer.open || dealOf(offer)) return null;
  if (offer.status === 'interested') {
    return (
      <Button
        kind="plain"
        label={t('offers.withdraw')}
        busy={isPending}
        onPress={() => mutate({ offer, status: 'pending' })}
      />
    );
  }
  if (!offer.compatible) {
    return <Button kind="plain" label={t('review.ask')} href={{ pathname: '/revisao', params: { id: offer.id } }} />;
  }
  return (
    <AnswerButtons
      busy={isPending}
      canDismiss={offer.status === 'pending'}
      onAnswer={(status) => mutate({ offer, status })}
    />
  );
}

/** Quién contrata: lo que cuenta de sí y lo que opinaron otros profesionales. */
function Employer({ offer }: { offer: Offer }) {
  const { t } = useLanguage();
  const hasRatings = !!offer.reputation?.ratings;
  if (!offer.employer_about && !hasRatings) return null;
  return (
    <Panel>
      <Text role="heading" aria-level={2} style={text.heading}>
        {offer.employer_name}
      </Text>
      {!!offer.employer_about && <Text style={text.body}>{offer.employer_about}</Text>}
      {hasRatings && (
        <Button
          kind="plain"
          label={t('rating.see')}
          href={{ pathname: '/avaliacoes', params: { id: offer.employer_id } }}
        />
      )}
    </Panel>
  );
}

export function OfferPage({ id }: { id: string }) {
  const { t } = useLanguage();
  const query = useOffer(id);
  const decide = useDecide();

  const noticeOf = (offer: Offer) => {
    if (!offer.open) return t(endOf(offer));
    if (offer.status === 'interested') return t(offer.review_note ? 'review.waiting' : 'offers.waiting');
    return offer.compatible ? null : t('offers.missingText');
  };

  return (
    <Screen
      narrow
      title={t('job.title')}
      footer={
        <>
          <SaveProblem error={decide.error} gone="job.gone" />
          {query.data && <OfferActions offer={query.data} decide={decide} />}
        </>
      }
    >
      <TopBar>
        <BackButton />
        <LanguageButton />
      </TopBar>
      <QueryView query={query}>
        {(offer) => {
          if (!offer) return <Notice>{t('job.gone')}</Notice>;
          const deal = dealOf(offer);
          const notice = noticeOf(offer);
          return (
            <>
              {deal && <DealLink deal={deal} />}
              {!deal && notice && <Notice>{notice}</Notice>}
              <OfferCard offer={offer} headingLevel={1} />
              <Employer offer={offer} />
              <ReportLink target="job" id={id} personId={offer.employer_id} />
            </>
          );
        }}
      </QueryView>
    </Screen>
  );
}
