import { Link, useParams } from 'react-router-dom';

import { PageHeader } from '../../components/ui/PageHeader';
import { StatusChip } from '../../components/ui/StatusChip';
import { useTranslation } from '../../i18n/I18nContext';
import type { RequestListItem } from '../../types/domain';

interface RequestDetailsProps {
  request?: RequestListItem | null;
  loading?: boolean;
  error?: string | null;
}

export function RequestDetails({
  request,
  loading = false,
  error = null,
}: RequestDetailsProps) {
  const { tr, formatDate } = useTranslation();
  const { requestId } = useParams<{ requestId: string }>();

  // Never display a previously loaded request for a different URL.
  const matchingRequest =
    request && request.id === requestId ? request : undefined;

  const message = loading
    ? tr('Chargement de la demande…', 'Loading request…')
    : error
      ? tr('Impossible de charger cette demande.', 'Unable to load this request.')
      : request === null
        ? tr('Cette demande est introuvable.', 'This request could not be found.')
        : !matchingRequest
          ? tr('Informations de la demande indisponibles.', 'Request information unavailable.')
          : null;

  return (
    <div className="dashboard-view">
      <PageHeader
        eyebrow={tr('Portail employeur', 'Employer portal')}
        title={tr('Détails de la demande', 'Request details')}
        description={tr(
          'Consultez les informations et le statut de votre demande.',
          'Review the information and status of your request.',
        )}
        action={
          <Link className="secondary-button" to="/requests">
            {tr('← Retour à mes demandes', '← Back to my requests')}
          </Link>
        }
      />

      <section className="panel" aria-busy={loading}>
        <div className="panel-header">
          <h2>{tr('Aperçu de la demande', 'Request overview')}</h2>
        </div>

        {message ? (
          <div className="employer-empty-panel">
            <p role={error ? 'alert' : 'status'}>{message}</p>
          </div>
        ) : matchingRequest ? (
          <dl className="profile-details">
            <div>
              <dt>{tr('Référence', 'Reference')}</dt>
              <dd>{matchingRequest.reference}</dd>
            </div>

            <div>
              <dt>{tr('Statut', 'Status')}</dt>
              <dd>
                <StatusChip status={matchingRequest.status} />
              </dd>
            </div>

            <div>
              <dt>{tr('Soumise le', 'Submitted on')}</dt>
              <dd>{formatDate(matchingRequest.submittedAt)}</dd>
            </div>
          </dl>
        ) : null}
      </section>
    </div>
  );
}
