import CircleX from 'lucide-react-native/icons/circle-x';
import Handshake from 'lucide-react-native/icons/handshake';
import UserCheck from 'lucide-react-native/icons/user-check';
import { Fragment, type PropsWithChildren } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/button';
import { ProblemText } from '@/components/form';
import { useJobTexts } from '@/components/job/texts';
import { useLanguage } from '@/i18n';
import { resend, termsOf, useOutbox, type Deal, type Message } from '@/lib/deals';
import { useAccount } from '@/lib/session';
import { bento, colors, spacing, text } from '@/theme';

/** Globo de la conversación. Lo propio va a la derecha y en color, y todos dicen de quién son. */
function Bubble({ mine, footer, children }: PropsWithChildren<{ mine: boolean; footer: string }>) {
  return (
    <View style={[styles.bubble, mine ? styles.mine : styles.theirs]}>
      <Text selectable style={[text.body, mine && styles.onMine]}>
        {children}
      </Text>
      <Text style={[text.small, mine && styles.onMineMuted]}>{footer}</Text>
    </View>
  );
}

const eventIcons = { chosen: UserCheck, agreed: Handshake, ended: CircleX };

/** Lo que no escribió nadie: qué cambió o qué falta. */
export function Remark({ kind, children }: { kind?: keyof typeof eventIcons; children: string }) {
  const Icon = kind && eventIcons[kind];
  return (
    <View style={styles.remark}>
      {Icon && <Icon color={colors.primary} size={20} />}
      <Text style={[text.small, styles.remarkText]}>{children}</Text>
    </View>
  );
}

type EntryProps = { deal: Deal; message: Message };

function Proposal({ deal, message: { id, sender_id, proposals, created_at } }: EntryProps) {
  const { t } = useLanguage();
  const texts = useJobTexts();
  const mine = sender_id === useAccount().userId;
  const terms = termsOf(deal.jobs, proposals);
  const isCurrent = id === deal.proposal_id && deal.status !== 'ended';
  const state = isCurrent ? (deal.status === 'agreed' ? 'accepted' : 'waiting') : 'replaced';
  return (
    <View style={[styles.proposal, isCurrent && styles.current, mine && styles.right]}>
      <Text style={text.heading}>
        {t(mine ? 'chat.proposalMine' : 'chat.proposalTheirs', { name: deal.other_name })}
      </Text>
      <Text style={text.body}>{texts.dates(terms)}</Text>
      <Text style={text.body}>
        {texts.days(terms)} · {texts.hours(terms)}
      </Text>
      <Text style={text.body}>{texts.pay(terms)}</Text>
      <Text style={text.small}>
        <Text style={isCurrent && styles.state}>{t(`chat.${state}`)}</Text> · {texts.clock(created_at)}
      </Text>
      {state === 'waiting' && !mine && (
        <Button label={t('chat.respond')} href={{ pathname: '/condicoes', params: { id: deal.id } }} />
      )}
    </View>
  );
}

function Entry({ deal, message }: EntryProps) {
  const { t } = useLanguage();
  const texts = useJobTexts();
  const mine = message.sender_id === useAccount().userId;
  const { kind, body, created_at } = message;
  const name = deal.other_name;
  if (kind === 'proposal') return <Proposal deal={deal} message={message} />;
  if (kind === 'message') {
    return (
      <Bubble mine={mine} footer={`${mine ? t('chat.you') : name} · ${texts.clock(created_at)}`}>
        {body}
      </Bubble>
    );
  }
  return (
    <Remark kind={kind}>{`${t(`chat.${kind}${mine ? 'Mine' : 'Theirs'}`, { name })} ${texts.clock(created_at)}`}</Remark>
  );
}

/** Lo que la persona escribió y todavía no se guardó. */
function Outbox({ deal, messages }: { deal: Deal; messages: Message[] }) {
  const { t } = useLanguage();
  return useOutbox(deal.id)
    .filter(({ id }) => !messages.some((message) => message.id === id))
    .map(({ id, body, failed }) => (
      <Fragment key={id}>
        <Bubble mine footer={failed ? t('chat.you') : t('chat.sending')}>
          {body}
        </Bubble>
        {failed && (
          <View style={styles.failed}>
            <ProblemText>{t('chat.failed')}</ProblemText>
            {deal.status !== 'ended' && (
              <Button kind="plain" label={t('common.tryAgain')} onPress={() => resend(id)} />
            )}
          </View>
        )}
      </Fragment>
    ));
}

/** Todo lo que pasó en una negociación, en orden. */
export function Log({ deal, messages }: { deal: Deal; messages: Message[] }) {
  const { t } = useLanguage();
  const texts = useJobTexts();
  return (
    <View role="log" aria-label={t('chat.log')} style={styles.log}>
      {messages.map((message, index) => {
        const day = texts.day(message.created_at);
        const isNewDay = !index || day !== texts.day(messages[index - 1].created_at);
        return (
          <Fragment key={message.id}>
            {isNewDay && <Text style={styles.day}>{day}</Text>}
            <Entry deal={deal} message={message} />
          </Fragment>
        );
      })}
      <Outbox deal={deal} messages={messages} />
    </View>
  );
}

const styles = StyleSheet.create({
  log: { flexGrow: 1, justifyContent: 'flex-end', gap: spacing.s },
  day: { ...text.small, alignSelf: 'center', marginTop: spacing.s },
  bubble: { maxWidth: '86%', gap: 2, paddingHorizontal: bento.padding, paddingVertical: 10, borderRadius: 18 },
  mine: { alignSelf: 'flex-end', borderBottomRightRadius: bento.innerRadius, backgroundColor: colors.primary },
  theirs: { alignSelf: 'flex-start', borderBottomLeftRadius: bento.innerRadius, backgroundColor: colors.surface },
  onMine: { color: colors.onPrimary },
  onMineMuted: { color: colors.onPrimaryMuted },
  remark: {
    maxWidth: '100%',
    flexDirection: 'row',
    alignSelf: 'center',
    alignItems: 'center',
    gap: spacing.s,
    paddingHorizontal: bento.padding,
    paddingVertical: spacing.s,
    borderRadius: bento.radius,
    backgroundColor: colors.sheet,
  },
  remarkText: { flexShrink: 1 },
  proposal: {
    alignSelf: 'flex-start',
    width: '86%',
    gap: spacing.xs,
    padding: bento.padding,
    borderWidth: 2,
    borderColor: 'transparent',
    borderRadius: bento.radius,
    backgroundColor: colors.surface,
  },
  current: { borderColor: colors.primary },
  right: { alignSelf: 'flex-end' },
  state: { color: colors.primary, fontWeight: '700' },
  failed: { alignSelf: 'flex-end', alignItems: 'flex-end', gap: spacing.xs },
});
