import type { Href } from 'expo-router';
import ArrowLeftRight from 'lucide-react-native/icons/arrow-left-right';
import CircleCheck from 'lucide-react-native/icons/circle-check';
import CircleDot from 'lucide-react-native/icons/circle-dot';
import CircleMinus from 'lucide-react-native/icons/circle-minus';
import CircleX from 'lucide-react-native/icons/circle-x';
import Pencil from 'lucide-react-native/icons/pencil';
import { StyleSheet, Text, View } from 'react-native';

import { Touchable } from '@/components/touchable';
import { useLanguage } from '@/i18n';
import type { Applicant, AskedSkill, Job, Offer } from '@/lib/jobs';
import { levels, type Level } from '@/lib/profile';
import { useAccount } from '@/lib/session';
import { bento, colors, text } from '@/theme';

import { useJobTexts } from './texts';

const icons = {
  asked: { icon: CircleDot, color: colors.textMuted },
  fits: { icon: CircleCheck, color: colors.primary },
  partly: { icon: CircleMinus, color: colors.warning },
  missing: { icon: CircleX, color: colors.danger },
  changed: { icon: ArrowLeftRight, color: colors.warning },
};

type ReasonProps = { state: keyof typeof icons; title: string; detail: string; fix?: Href };

/** Una razón por la que un trabajo combina o no. Si falta algo, abre la parte del perfil donde se arregla. */
export function Reason({ state, title, detail, fix }: ReasonProps) {
  const { t } = useLanguage();
  const { icon: Icon, color } = icons[state];
  const content = (
    <>
      <Icon color={color} size={20} role="img" aria-label={state === 'asked' ? undefined : t(`fit.${state}`)} />
      <View style={styles.texts}>
        <Text style={text.heading}>{title}</Text>
        <Text style={[text.small, state === 'missing' && styles.missing]}>{detail}</Text>
      </View>
    </>
  );
  if (state !== 'missing' || !fix) return <View style={styles.reason}>{content}</View>;
  return (
    <Touchable href={fix} style={[styles.reason, styles.fix]}>
      {content}
      <Pencil color={colors.primary} size={16} />
    </Touchable>
  );
}

type SkillReasonsProps = {
  asked: Job['job_skills'];
  /** Lo que sabe hacer el profesional. Sin esto, solo se muestra lo que se pide. */
  known?: Record<string, Level | null | undefined>;
  missing?: string[];
  /** "yours" si lo lee el propio profesional. */
  whose?: 'yours' | 'theirs';
};

export function SkillReasons({ asked, known, missing = [], whose = 'yours' }: SkillReasonsProps) {
  const { t } = useLanguage();
  const texts = useJobTexts();

  const stateOf = ({ skill_id, level }: AskedSkill): ReasonProps['state'] => {
    if (!known) return 'asked';
    if (missing.includes(skill_id)) return 'missing';
    const own = known[skill_id];
    return own && levels.indexOf(own) >= levels.indexOf(level) ? 'fits' : 'partly';
  };

  return texts.inOrder(asked).map((skill) => {
    const own = known?.[skill.skill_id];
    const parts = [
      t('fit.asked', { level: t(`levels.${skill.level}`) }) + (skill.required ? '' : ` (${t('job.optional')})`),
      own && t(`fit.${whose}`, { level: t(`levels.${own}`) }),
      known && !own && t(whose === 'yours' ? 'fit.notYours' : 'fit.notTheirs'),
    ];
    return (
      <Reason
        key={skill.skill_id}
        state={stateOf(skill)}
        title={texts.skillName(skill.skill_id)}
        detail={parts.filter(Boolean).join(' · ')}
        fix={whose === 'yours' ? '/perfil/habilidades' : undefined}
      />
    );
  });
}

type ApplicantReasonsProps = {
  asked: Job['job_skills'];
  applicant: Applicant;
};

/** Por qué un interesado combina con el trabajo, o qué le falta, como lo ve quien contrata. */
export function ApplicantReasons({ asked, applicant }: ApplicantReasonsProps) {
  const { t } = useLanguage();
  const texts = useJobTexts();
  const { worker_profiles: worker, missing_skills, missing_slots, too_far } = applicant;
  return (
    <>
      <SkillReasons
        asked={asked}
        known={Object.fromEntries(worker.worker_skills.map(({ skill_id, level }) => [skill_id, level]))}
        missing={missing_skills}
        whose="theirs"
      />
      {missing_slots.length > 0 && (
        <Reason state="missing" title={t('fit.slots')} detail={t('fit.slotsNotTheirs', { slots: texts.slots(missing_slots) })} />
      )}
      {too_far && <Reason state="missing" title={texts.zone(worker)} detail={t('fit.tooFarForThem')} />}
    </>
  );
}

/** Por qué un trabajo combina con el profesional que lo mira, o qué le falta. */
export function OfferReasons({ offer }: { offer: Offer }) {
  const { t } = useLanguage();
  const texts = useJobTexts();
  const { profile } = useAccount();
  const { missing_slots: missingSlots } = offer;
  return (
    <>
      <SkillReasons asked={offer.job_skills} known={profile.skills} missing={offer.missing_skills} />
      <Reason
        state={missingSlots.length ? 'missing' : 'fits'}
        title={t('fit.slots')}
        detail={missingSlots.length ? t('fit.slotsMissing', { slots: texts.slots(missingSlots) }) : t('fit.slotsFit')}
        fix="/perfil/disponibilidade"
      />
      {offer.too_far && (
        <Reason
          state="missing"
          title={texts.zone(offer)}
          detail={t('fit.tooFar', { km: offer.km, max: profile.maxDistanceKm })}
          fix="/perfil/regiao"
        />
      )}
    </>
  );
}

const styles = StyleSheet.create({
  reason: { flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: bento.innerRadius },
  fix: { minHeight: 44 },
  texts: { flex: 1 },
  missing: { color: colors.danger, fontWeight: '600' },
});
