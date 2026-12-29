import type { Metadata } from 'expo-router/server';
import ScrollText from 'lucide-react-native/icons/scroll-text';
import ShieldCheck from 'lucide-react-native/icons/shield-check';
import Trash from 'lucide-react-native/icons/trash-2';
import UserX from 'lucide-react-native/icons/user-x';
import { Text } from 'react-native';

import { Panel, SaveProblem } from '@/components/form';
import { LinkRow } from '@/components/link-row';
import { QueryView } from '@/components/query-view';
import { LoadingScreen, Screen } from '@/components/screen';
import { SupportRow } from '@/components/support';
import { SwitchRow } from '@/components/switch-row';
import { BackButton, LanguageButton, TopBar } from '@/components/top-bar';
import { useLanguage } from '@/i18n';
import { privacy, rules } from '@/i18n/legal';
import { pt } from '@/i18n/pt';
import { useEmailNotices, useSetEmailNotices } from '@/lib/account';
import { useAccount, useSession } from '@/lib/session';
import { text } from '@/theme';

export function generateMetadata(): Metadata {
  return { title: pt.account.title };
}

function EmailNotices() {
  const { t } = useLanguage();
  const saved = useEmailNotices();
  const { mutate, isPending, variables, error } = useSetEmailNotices(useAccount().userId);
  return (
    <QueryView query={saved}>
      {(value) => (
        <Panel>
          <SwitchRow
            label={t('account.emailNotices')}
            detail={t('account.emailNoticesText')}
            value={isPending ? variables : value}
            onChange={mutate}
          />
          <SaveProblem error={error} />
        </Panel>
      )}
    </QueryView>
  );
}

function Account() {
  const { language, t } = useLanguage();
  const { email } = useAccount();
  const pages = [
    { href: '/bloqueados', icon: UserX, title: t('blocks.title') },
    { href: '/regras', icon: ScrollText, title: rules[language].title },
    { href: '/privacidade', icon: ShieldCheck, title: privacy[language].title },
    { href: '/excluir-conta', icon: Trash, title: t('deletion.title') },
  ] as const;
  return (
    <Screen narrow title={t('account.title')}>
      <TopBar>
        <BackButton />
        <LanguageButton />
      </TopBar>
      <Panel>
        <Text role="heading" aria-level={1} style={text.title}>
          {t('account.title')}
        </Text>
        <Text style={text.body}>{t('account.email', { email })}</Text>
      </Panel>
      <EmailNotices />
      {pages.map(({ href, icon, title }) => (
        <LinkRow key={href} href={href} icon={icon}>
          <Text style={text.heading}>{title}</Text>
        </LinkRow>
      ))}
      <SupportRow />
    </Screen>
  );
}

export default function AccountScreen() {
  const { session } = useSession();
  return session.status === 'ready' ? <Account /> : <LoadingScreen />;
}
