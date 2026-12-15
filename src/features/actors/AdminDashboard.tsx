import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { PageHeader } from '../../components/ui/PageHeader';
import { useTranslation } from '../../i18n/I18nContext';
import { useData } from './common';
import '../../styles/admin-dashboard.css';

interface PendingAccount {
  id: string;
  displayName: string;
  roleLabel: string;
  requestedAt: string | null;
}

interface PendingAccountsResponse {
  items: PendingAccount[];
}

export function AdminDashboard() {
  const { tr, formatDate } = useTranslation();
  const state = useData<PendingAccountsResponse>('/admin/activation-requests');

  const accounts = Array.isArray(state.data?.items) ? state.data.items : null;

  const error =
    state.error ||
    (!state.loading && accounts === null
      ? tr(
          'Impossible de lire la liste des comptes en attente.',
          'Unable to read the pending accounts response.',
        )
      : '');

  return (
    <div className="admin-dashboard">
      <PageHeader
        eyebrow={tr('Espace administrateur', 'Administrator workspace')}
        title={tr('Tableau de bord', 'Dashboard')}
        description={tr(
          'Examinez et activez les comptes en attente de validation.',
          'Review accounts awaiting activation.',
        )}
      />

      <section
        className="admin-dashboard__panel"
        aria-labelledby="pending-accounts-title"
        aria-busy={state.loading}
      >
        <header className="admin-dashboard__panel-header">
          <h2 id="pending-accounts-title">
            {tr('Comptes en attente d’activation', 'Accounts awaiting activation')}
          </h2>

          <Link
            className="page-icon-button"
            to="/admin/users"
            aria-label={tr('Voir les comptes', 'View accounts')}
            title={tr('Voir les comptes', 'View accounts')}
          >
            <ArrowRight size={18} aria-hidden="true" />
          </Link>
        </header>

        <div className="admin-dashboard__table-wrapper">
          <table aria-labelledby="pending-accounts-title">
            <thead>
              <tr>
                <th scope="col">{tr('Nom', 'Name')}</th>
                <th scope="col">{tr('Rôle', 'Role')}</th>
                <th scope="col">{tr('Demandé le', 'Requested')}</th>
                <th scope="col">{tr('Action', 'Action')}</th>
              </tr>
            </thead>

            <tbody>
              {state.loading ? (
                <tr>
                  <td colSpan={4}>
                    <div className="admin-dashboard__state" role="status">
                      {tr('Chargement des comptes…', 'Loading accounts…')}
                    </div>
                  </td>
                </tr>
              ) : error ? (
                <tr>
                  <td colSpan={4}>
                    <div className="admin-dashboard__state" role="alert">
                      <p>{error}</p>

                      <button type="button" onClick={state.reload}>
                        {tr('Réessayer', 'Retry')}
                      </button>
                    </div>
                  </td>
                </tr>
              ) : accounts?.length === 0 ? (
                <tr>
                  <td colSpan={4}>
                    <div className="admin-dashboard__state">
                      <span className="admin-dashboard__empty-icon" aria-hidden="true">
                        <svg
                          width="42"
                          height="42"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.5"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        >
                          <circle cx="12" cy="7" r="4" />
                          <path d="M4 21v-2a8 8 0 0 1 16 0v2Z" />
                        </svg>
                      </span>

                      <p>{tr('Aucun compte en attente d’activation.', 'No accounts awaiting activation.')}</p>
                    </div>
                  </td>
                </tr>
              ) : (
                accounts?.map((account) => (
                  <tr key={account.id}>
                    <td>{account.displayName}</td>
                    <td>{account.roleLabel}</td>
                    <td>{formatDate(account.requestedAt)}</td>
                    <td>
                      <Link to="/admin/users">
                        {tr('Gérer les comptes', 'Manage accounts')}
                      </Link>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
