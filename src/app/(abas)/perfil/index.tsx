import type { Metadata } from 'expo-router/server';
import Building from 'lucide-react-native/icons/building-2';
import Phone from 'lucide-react-native/icons/phone';
import Settings from 'lucide-react-native/icons/settings';
import User from 'lucide-react-native/icons/user';
import { Text } from 'react-native';

import { Bento, Half, Row, Tile } from '@/components/bento';
import { LinkRow } from '@/components/link-row';
import { IdentityTile } from '@/components/profile/identity';
import { AvailabilityTile, SkillsTile, ZoneTile } from '@/components/profile/tiles';
import { ReputationTile } from '@/components/reputation';
import { LoadingScreen, Screen } from '@/components/screen';
import { TabBar } from '@/components/tab-bar';
import { LanguageButton, SignOutButton, TopBar } from '@/components/top-bar';
import { useLanguage } from '@/i18n';
import { pt } from '@/i18n/pt';
import { usePerson } from '@/lib/deals';
import { useAccount, useSession } from '@/lib/session';
import { colors, text } from '@/theme';

export function generateMetadata(): Metadata {
  return { title: pt.common.yourProfile };
}

/** El teléfono que ven los demás al cerrar un acuerdo. Aparece recién cuando la persona ya lo dio. */
function PhoneRow() {
  const { t } = useLanguage();
  const phone = usePerson(useAccount().userId).data?.phone;
  if (!phone) return null;
  return (
    <LinkRow href="/perfil/telefone" icon={Phone}>
      <Text style={text.heading}>{phone}</Text>
      <Text style={text.small}>{t('contact.shared')}</Text>
    </LinkRow>
  );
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
          <ReputationTile userId={session.userId} />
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
      <PhoneRow />
      <LinkRow href="/conta" icon={Settings}>
        <Text style={text.heading}>{t('account.title')}</Text>
        <Text style={text.small}>{t('account.summary')}</Text>
      </LinkRow>
      {isWorker && <Text style={text.small}>{t('profile.privacy')}</Text>}
    </Screen>
  );
}
