import { router, useLocalSearchParams } from 'expo-router';
import type { Metadata } from 'expo-router/server';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/button';
import { Choice } from '@/components/choice';
import { Field, Panel } from '@/components/form';
import { FormScreen } from '@/components/form-screen';
import { LoadingScreen, Screen } from '@/components/screen';
import { SwitchRow } from '@/components/switch-row';
import { goBack, LanguageButton, TopBar } from '@/components/top-bar';
import { useLanguage } from '@/i18n';
import { pt } from '@/i18n/pt';
import { MAX_REPORT_DETAILS, reportReasons, useReport, type ReportReason, type ReportTarget } from '@/lib/safety';
import { useAccount, useSession } from '@/lib/session';
import { spacing, text } from '@/theme';

export function generateMetadata(): Metadata {
  return { title: pt.report.title };
}

type Params = {
  /** Qué se denuncia, y su `id`. */
  alvo: ReportTarget;
  id: string;
  /** Quién lo hizo, para poder bloquearlo. */
  pessoa?: string;
};

/** Lo que se hizo, y cómo seguir. */
function Done({ reported, blocked }: { reported: boolean; blocked: boolean }) {
  const { t } = useLanguage();
  const title = t(reported ? 'report.sent' : 'report.blocked');
  return (
    <Screen narrow title={title}>
      <TopBar>
        <View />
        <LanguageButton />
      </TopBar>
      <Panel>
        <Text role="heading" aria-level={1} style={text.title}>
          {title}
        </Text>
        {reported && <Text style={text.body}>{t('report.sentText')}</Text>}
        {blocked && <Text style={text.body}>{t('report.blockedText')}</Text>}
        {/* Después de un bloqueo, la pantalla anterior puede ser de algo que ya no se ve. */}
        <Button label={t('common.continue')} onPress={() => (blocked ? router.dismissTo('/trabalhos') : goBack())} />
      </Panel>
    </Screen>
  );
}

function ReportForm({ alvo: target, id: targetId, pessoa: personId }: Params) {
  const { t } = useLanguage();
  const { role } = useAccount().profile;
  const { mutateAsync } = useReport();
  const [id] = useState(() => crypto.randomUUID()); // Si se reintenta, el servidor sabe que es la misma.
  const [reason, setReason] = useState<ReportReason | null>(null);
  const [details, setDetails] = useState('');
  const [blocks, setBlocks] = useState(false);
  const [tried, setTried] = useState(false);
  const [done, setDone] = useState(false);

  if (done) return <Done reported={!!reason} blocked={blocks} />;

  // Que no le pagaron solo lo puede decir quien trabajó.
  const reasons = reportReasons.filter((value) => value !== 'unpaid' || (target === 'negotiation' && role === 'worker'));
  const problem = () => {
    if (!reason && !blocks) return t(personId ? 'report.nothingOrBlock' : 'report.nothing');
    return reason === 'other' && !details.trim() ? t('report.detailsMissing') : null;
  };
  const submit = async () => {
    setTried(true);
    if (problem()) return;
    await mutateAsync({ id, target, targetId, reason, details, blockedId: (blocks && personId) || null });
    setDone(true);
  };

  return (
    <FormScreen
      title={t(personId ? 'report.title' : 'report.short')}
      submitLabel={t(!blocks ? 'report.send' : reason ? 'report.sendAndBlock' : 'report.blockOnly')}
      problem={tried ? problem() : null}
      failed="report.failed"
      onSubmit={submit}
    >
      <Text style={text.body}>{t('report.text')}</Text>
      <View role="group" aria-label={t('report.reason')} style={styles.reasons}>
        <Text role="heading" aria-level={2} style={text.heading}>
          {t('report.reason')}
        </Text>
        {reasons.map((value) => (
          <Choice
            key={value}
            label={t(`report.${value}`)}
            selected={value === reason}
            onPress={() => setReason(value === reason ? null : value)}
          />
        ))}
      </View>
      {reason && (
        <Field
          label={t(reason === 'other' ? 'report.detailsNeeded' : 'report.details')}
          hint={t('report.detailsHint')}
          value={details}
          onChangeText={setDetails}
          multiline
          maxLength={MAX_REPORT_DETAILS}
        />
      )}
      {!!personId && (
        <SwitchRow label={t('report.block')} detail={t('report.blockText')} value={blocks} onChange={setBlocks} />
      )}
    </FormScreen>
  );
}

export default function ReportScreen() {
  const params = useLocalSearchParams<Params>();
  const { session } = useSession();
  return session.status === 'ready' ? <ReportForm {...params} /> : <LoadingScreen />;
}

const styles = StyleSheet.create({
  reasons: { gap: spacing.s },
});
