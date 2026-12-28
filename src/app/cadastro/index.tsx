import { router } from 'expo-router';
import type { Metadata } from 'expo-router/server';
import Briefcase from 'lucide-react-native/icons/briefcase';
import User from 'lucide-react-native/icons/user';
import { StyleSheet, Text, View } from 'react-native';

import { Bento, Half, Tile } from '@/components/bento';
import { LoadingScreen, Screen } from '@/components/screen';
import { LanguageButton, SignOutButton, TopBar } from '@/components/top-bar';
import { useLanguage } from '@/i18n';
import { pt } from '@/i18n/pt';
import { useDraft } from '@/lib/draft';
import { emptyProfile, type Role } from '@/lib/profile';
import { useSession } from '@/lib/session';
import { bento, colors, spacing, text } from '@/theme';

export function generateMetadata(): Metadata {
  return { title: pt.role.title };
}

const options = [
  { role: 'worker', icon: User },
  { role: 'employer', icon: Briefcase },
] as const;

export default function RoleScreen() {
  const { t } = useLanguage();
  const { session } = useSession();
  const { draft, setDraft } = useDraft();
  if (session.status !== 'needsProfile') return <LoadingScreen />;

  const choose = (role: Role) => {
    if (draft?.role !== role) setDraft(emptyProfile(role));
    router.push('/cadastro/dados');
  };

  return (
    <Screen title={t('role.title')}>
      <TopBar>
        <SignOutButton />
        <LanguageButton />
      </TopBar>
      <View style={styles.center}>
        <Text role="heading" aria-level={1} style={text.title}>
          {t('role.title')}
        </Text>
        <Bento>
          {options.map(({ role, icon: Icon }) => (
            <Half key={role}>
              <Tile onPress={() => choose(role)} style={styles.option}>
                <Icon color={colors.primary} size={32} />
                <View style={styles.texts}>
                  <Text style={text.heading}>{t(`role.${role}`)}</Text>
                  <Text style={text.small}>{t(`role.${role}Text`)}</Text>
                </View>
              </Tile>
            </Half>
          ))}
        </Bento>
        <Text style={text.small}>{t('role.note')}</Text>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  center: { flexGrow: 1, justifyContent: 'center', gap: bento.gap },
  option: { flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-start', gap: spacing.m },
  texts: { flex: 1, gap: spacing.xs },
});
