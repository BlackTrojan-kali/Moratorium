import { useTranslation } from '../../i18n/I18nContext';
import type { RequestStatus } from '../../types/domain';

export function StatusChip({ status }: { status: RequestStatus | string }) {
  const { statusLabel } = useTranslation();
  const key = status.toLowerCase().replaceAll(' ', '-');
  return <span className={`status-chip ${key}`}>{statusLabel(status)}</span>;
}
