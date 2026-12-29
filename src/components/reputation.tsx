import Star from 'lucide-react-native/icons/star';
import { StyleSheet, Text, View } from 'react-native';

import { useLanguage } from '@/i18n';
import { useReputation, type Reputation } from '@/lib/ratings';
import { colors, spacing, text } from '@/theme';

import { Tile } from './bento';

const locales = { pt: 'pt-BR', es: 'es' };

/** Escribe la reputación de alguien en el idioma de quien la lee. */
export function useReputationTexts() {
  const { language, t } = useLanguage();
  return {
    /** "4,8 de 5", o que todavía no hay calificaciones. */
    score: ({ stars }: Reputation) =>
      stars === null
        ? t('rating.none')
        : t('rating.outOf', {
            stars: stars.toLocaleString(locales[language], { minimumFractionDigits: 1, maximumFractionDigits: 1 }),
          }),
    /** De dónde sale: cuántas personas calificaron, y cuántos acuerdos cumplió o canceló. */
    basis: ({ ratings, finished, cancelled }: Reputation) =>
      [
        ratings && t('rating.count', { count: ratings }),
        finished && t('rating.finished', { count: finished }),
        cancelled && t('rating.cancelled', { count: cancelled }),
      ]
        .filter(Boolean)
        .map((part) => `${part}`.replace(/ /g, '\u00a0')) // El renglón se corta entre un dato y otro, no en medio.
        .join(' · '),
  };
}

type ReputationLineProps = {
  value: Reputation | null;
  /** Sobre el mosaico verde va en claro. */
  onColor?: boolean;
};

/** Lo que se sabe de alguien por sus trabajos anteriores, en una línea. */
export function ReputationLine({ value, onColor }: ReputationLineProps) {
  const texts = useReputationTexts();
  if (!value) return null;
  const color = onColor ? colors.onPrimary : colors.primary;
  return (
    <View style={styles.line}>
      <Star color={color} fill={value.stars === null ? 'none' : color} size={18} style={styles.icon} />
      <Text style={[text.small, styles.text, onColor && styles.onColor]}>
        <Text style={styles.score}>{texts.score(value)}</Text>
        {!!texts.basis(value) && ` · ${texts.basis(value)}`}
      </Text>
    </View>
  );
}

/** La reputación de una persona en su perfil. Si ya tiene calificaciones, las abre. */
export function ReputationTile({ userId }: { userId: string }) {
  const { t } = useLanguage();
  const texts = useReputationTexts();
  const { data: reputation } = useReputation(userId);
  if (!reputation) return null;
  return (
    <Tile
      href={reputation.ratings ? { pathname: '/avaliacoes', params: { id: userId } } : undefined}
      style={styles.tile}
    >
      <Text role="heading" aria-level={2} style={styles.title}>
        {t('rating.title')}
      </Text>
      <View style={styles.heading}>
        <Star color={colors.primary} fill={reputation.stars === null ? 'none' : colors.primary} size={22} />
        <Text style={text.heading}>{texts.score(reputation)}</Text>
      </View>
      {!!texts.basis(reputation) && <Text style={text.small}>{texts.basis(reputation)}</Text>}
    </Tile>
  );
}

const styles = StyleSheet.create({
  tile: { gap: spacing.xs },
  line: { flexDirection: 'row', gap: spacing.s },
  icon: { marginTop: 1 },
  text: { flex: 1 },
  score: { fontWeight: '700' },
  onColor: { color: colors.onPrimary },
  title: { ...text.small, fontWeight: '600' },
  heading: { flexDirection: 'row', alignItems: 'center', gap: spacing.s },
});
