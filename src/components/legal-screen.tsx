import { StyleSheet, Text, View } from 'react-native';

import { useLanguage, type Language } from '@/i18n';
import type { LegalPage } from '@/i18n/legal';
import { spacing, text } from '@/theme';

import { Panel } from './form';
import { Screen } from './screen';
import { SupportRow } from './support';
import { BackButton, LanguageButton, TopBar } from './top-bar';

/** Las reglas o la privacidad. Se leen también sin cuenta. */
export function LegalScreen({ page }: { page: Record<Language, LegalPage> }) {
  const { language } = useLanguage();
  const { title, intro, sections } = page[language];
  return (
    <Screen narrow title={title}>
      <TopBar>
        <BackButton />
        <LanguageButton />
      </TopBar>
      <Panel>
        <Text role="heading" aria-level={1} style={text.title}>
          {title}
        </Text>
        <Text style={text.small}>{intro}</Text>
        {sections.map((section) => (
          <View key={section.title} style={styles.section}>
            <Text role="heading" aria-level={2} style={text.heading}>
              {section.title}
            </Text>
            {section.text.map((paragraph) => (
              <Text key={paragraph} style={text.body}>
                {paragraph}
              </Text>
            ))}
          </View>
        ))}
      </Panel>
      <SupportRow />
    </Screen>
  );
}

const styles = StyleSheet.create({
  section: { gap: spacing.s, marginTop: spacing.s },
});
