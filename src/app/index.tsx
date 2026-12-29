import Constants from 'expo-constants';
import type { Metadata } from 'expo-router/server';
import Briefcase from 'lucide-react-native/icons/briefcase';
import BrushCleaning from 'lucide-react-native/icons/brush-cleaning';
import Hammer from 'lucide-react-native/icons/hammer';
import MapPin from 'lucide-react-native/icons/map-pin';
import Trash from 'lucide-react-native/icons/trash-2';
import User from 'lucide-react-native/icons/user';
import Utensils from 'lucide-react-native/icons/utensils';
import type { ComponentType } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Bento, Half, Row, Tile } from '@/components/bento';
import { Button } from '@/components/button';
import { IconLink } from '@/components/icon-link';
import { LegalLinks } from '@/components/legal-links';
import { HeroShapes } from '@/components/mosaic';
import { Screen } from '@/components/screen';
import { LanguageButton, TopBar } from '@/components/top-bar';
import { useLanguage } from '@/i18n';
import { pt } from '@/i18n/pt';
import { useServerStatus } from '@/lib/use-server-status';
import { bento, colors, spacing, text } from '@/theme';

// El nombre es provisional y vive solo en app.json.
const appName = Constants.expoConfig?.name ?? '';

export function generateMetadata(): Metadata {
  return { title: appName, description: pt.home.tagline };
}

type Icon = ComponentType<{ color: string; size: number }>;

function Topic({ icon: TopicIcon, label }: { icon: Icon; label: string }) {
  return (
    <Tile>
      <TopicIcon color={colors.primary} size={28} />
      <Text style={text.heading}>{label}</Text>
    </Tile>
  );
}

function Side({ icon: SideIcon, title, children }: { icon: Icon; title: string; children: string }) {
  return (
    <Half>
      <Tile href="/criar-conta" style={styles.side}>
        <SideIcon color={colors.primary} size={28} />
        <View style={styles.sideText}>
          <Text role="heading" aria-level={2} style={text.heading}>
            {title}
          </Text>
          <Text style={text.small}>{children}</Text>
        </View>
      </Tile>
    </Half>
  );
}

export default function HomeScreen() {
  const { t } = useLanguage();
  const status = useServerStatus();

  return (
    <Screen title={appName}>
      <TopBar>
        <Text role="heading" aria-level={1} style={text.heading}>
          {appName}
        </Text>
        <LanguageButton />
      </TopBar>

      <View style={styles.center}>
        <Bento>
          <Half>
            <Tile main rows={2} style={styles.hero}>
              <HeroShapes />
              <Text style={styles.tagline}>{t('home.tagline')}</Text>
              <View style={styles.actions}>
                <Button kind="light" label={t('auth.signUp')} href="/criar-conta" />
                <Button kind="ghost" label={t('auth.haveAccount')} href="/entrar" />
              </View>
            </Tile>
          </Half>
          <Half>
            <Row>
              <Topic icon={BrushCleaning} label={t('home.cleaning')} />
              <Topic icon={Utensils} label={t('home.events')} />
            </Row>
            <Row>
              <Topic icon={Hammer} label={t('home.works')} />
              <Topic icon={MapPin} label={t('home.region')} />
            </Row>
          </Half>
          <Side icon={User} title={t('home.forWorkers')}>
            {t('home.forWorkersText')}
          </Side>
          <Side icon={Briefcase} title={t('home.forEmployers')}>
            {t('home.forEmployersText')}
          </Side>
        </Bento>
        <Text style={text.small}>{t('home.stage')}</Text>
        {(status === 'failed' || status === 'notConfigured') && (
          <Text style={[text.small, styles.warning]}>{t(`server.${status}`)}</Text>
        )}
        <LegalLinks>
          <IconLink icon={Trash} label={t('deletion.title')} href="/excluir-conta" />
        </LegalLinks>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  center: { flexGrow: 1, justifyContent: 'center', gap: bento.gap },
  hero: { padding: spacing.l, gap: spacing.l },
  tagline: { ...text.title, width: '78%', color: colors.onPrimary },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.s },
  side: { flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-start', gap: spacing.m },
  sideText: { flex: 1, gap: spacing.xs },
  warning: { color: colors.warning },
});
