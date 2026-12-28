import type { Metadata } from 'expo-router/server';
import Building from 'lucide-react-native/icons/building-2';
import User from 'lucide-react-native/icons/user';
import { Text } from 'react-native';

import { Bento, Half, Row, Tile } from '@/components/bento';
import { IdentityTile } from '@/components/profile/identity';
import { AvailabilityTile, SkillsTile, ZoneTile } from '@/components/profile/tiles';
import { LoadingScreen, Screen } from '@/components/screen';
import { TabBar } from '@/components/tab-bar';
import { LanguageButton, SignOutButton, TopBar } from '@/components/top-bar';
import { useLanguage } from '@/i18n';
import { pt } from '@/i18n/pt';
import { useSession } from '@/lib/session';
import { colors, text } from '@/theme';

export function generateMetadata(): Metadata {
  return { title: pt.common.yourProfile };
}

export default function ProfileScreen() {
  const { t } = useLanguage();
  const { session } = useSession();
  if (session.status !== 'ready') return <LoadingScreen />;

  const { profile } = session;
  const isWorker = profile.role === 'worker';
  const KindIcon = profile.kind === 'company' ? Building : User;

  return (
    <Screen title={t('common.yourProfile')} bar={<TabBar />}>
      <TopBar>
        <SignOutButton />
        <LanguageButton />
      </TopBar>
      <Bento>
        <Half>
          <IdentityTile profile={profile} editable />
        </Half>
        <Half>
          {isWorker ? (
            <Row>
              <SkillsTile profile={profile} editable />
              <>
                <ZoneTile profile={profile} editable />
                <AvailabilityTile profile={profile} editable />
              </>
            </Row>
          ) : (
            <Row>
              <ZoneTile profile={profile} editable />
              <Tile>
                <KindIcon color={colors.primary} size={24} />
                <Text style={text.heading}>{t(`profile.${profile.kind}`)}</Text>
              </Tile>
            </Row>
          )}
        </Half>
      </Bento>
      {isWorker && <Text style={text.small}>{t('profile.privacy')}</Text>}
    </Screen>
  );
}
