import Flag from 'lucide-react-native/icons/flag';

import { useLanguage } from '@/i18n';
import type { ReportTarget } from '@/lib/safety';

import { IconLink } from './icon-link';

type ReportLinkProps = {
  target: ReportTarget;
  id: string;
  /** A quién se puede bloquear. Falta en las calificaciones, que no dicen quién las escribió. */
  personId?: string;
  iconOnly?: boolean;
};

/** Abre la pantalla para denunciar algo o bloquear a quien lo hizo. */
export function ReportLink({ target, id, personId, iconOnly }: ReportLinkProps) {
  const { t } = useLanguage();
  return (
    <IconLink
      icon={Flag}
      label={t(personId ? 'report.title' : 'report.short')}
      iconOnly={iconOnly}
      href={{ pathname: '/denunciar', params: { alvo: target, id, pessoa: personId } }}
    />
  );
}
