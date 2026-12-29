import ScrollText from 'lucide-react-native/icons/scroll-text';
import ShieldCheck from 'lucide-react-native/icons/shield-check';
import type { PropsWithChildren } from 'react';
import { StyleSheet, View } from 'react-native';

import { useLanguage } from '@/i18n';
import { privacy, rules } from '@/i18n/legal';
import { spacing } from '@/theme';

import { IconLink } from './icon-link';

/** Las reglas y la privacidad, para leerlas antes de tener una cuenta. */
export function LegalLinks({ children }: PropsWithChildren) {
  const { language } = useLanguage();
  return (
    <View style={styles.links}>
      <IconLink icon={ScrollText} label={rules[language].title} href="/regras" />
      <IconLink icon={ShieldCheck} label={privacy[language].title} href="/privacidade" />
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  links: { flexDirection: 'row', flexWrap: 'wrap', columnGap: spacing.l },
});
