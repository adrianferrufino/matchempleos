import Plus from 'lucide-react-native/icons/plus';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Tile } from '@/components/bento';
import { useDealTexts } from '@/components/deal/texts';
import { HeroShapes } from '@/components/mosaic';
import { Screen } from '@/components/screen';
import { Segments } from '@/components/segments';
import { TabBar } from '@/components/tab-bar';
import { LanguageButton, TopBar } from '@/components/top-bar';
import { useLanguage } from '@/i18n';
import { activeDeal, endOf, isOpen, useOwnJobs, type OwnJob } from '@/lib/jobs';
import { colors, spacing, text } from '@/theme';

import { JobRow, PagedList } from './lists';

function OwnJobRow({ job }: { job: OwnJob }) {
  const { t } = useLanguage();
  const dealTexts = useDealTexts();
  const deal = activeDeal(job);
  const interested = job.matches[0].count;
  const stateText = () => {
    if (deal) return dealTexts.title(deal);
    return isOpen(job) ? t('ownJobs.interested', { count: interested }) : t(endOf(job));
  };
  return (
    <JobRow job={job}>
      <Text style={[styles.state, (deal || (isOpen(job) && interested > 0)) && styles.active]}>{stateText()}</Text>
    </JobRow>
  );
}

/** Los trabajos de un contratante. */
export function EmployerJobs() {
  const { t } = useLanguage();
  const [list, setList] = useState<'open' | 'closed'>('open');
  const jobs = useOwnJobs(list);
  return (
    <Screen narrow title={t('tabs.jobs')} bar={<TabBar />}>
      <TopBar>
        <Text role="heading" aria-level={1} style={text.title}>
          {t('tabs.jobs')}
        </Text>
        <LanguageButton />
      </TopBar>
      <Tile main href="/publicar/servicos" style={styles.publish}>
        <HeroShapes />
        <Plus color={colors.onPrimary} size={28} />
        <View style={styles.publishTexts}>
          <Text style={styles.publishTitle}>{t('ownJobs.publish')}</Text>
          <Text style={styles.publishText}>{t('ownJobs.publishText')}</Text>
        </View>
      </Tile>
      <Segments
        value={list}
        onChange={setList}
        options={[
          { value: 'open', label: t('ownJobs.open') },
          { value: 'closed', label: t('ownJobs.closed') },
        ]}
      />
      <PagedList query={jobs} empty={t(list === 'open' ? 'ownJobs.noneOpen' : 'ownJobs.noneClosed')}>
        {(job) => <OwnJobRow key={job.id} job={job} />}
      </PagedList>
    </Screen>
  );
}

const styles = StyleSheet.create({
  publish: { flexGrow: 0, flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-start', gap: spacing.m },
  publishTexts: { flexShrink: 1, width: '62%', gap: spacing.xs },
  publishTitle: { ...text.title, color: colors.onPrimary },
  publishText: { ...text.small, color: colors.onPrimaryMuted },
  state: { ...text.small, fontWeight: '700' },
  active: { color: colors.primary },
});
