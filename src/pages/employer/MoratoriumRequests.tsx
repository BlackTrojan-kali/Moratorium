import { useState } from 'react';
import { Link } from 'react-router-dom';

import { PageHeader } from '../../components/ui/PageHeader';
import {
  DataTable,
  type TableColumn,
} from '../../components/ui/DataTable';
import { StatusChip } from '../../components/ui/StatusChip';
import { useTranslation } from '../../i18n/I18nContext';
import type { RequestListItem } from '../../types/domain';
import { useNewRequestModal } from '../../features/deposit/NewRequestModalContext';

interface MoratoriumRequestsProps {
  requests?: RequestListItem[];
  loading?: boolean;
  error?: string | null;
  searchQuery?: string;
  statusFilter?: string;
  onSearchChange?: (value: string) => void;
  onStatusChange?: (value: string) => void;
}

export function MoratoriumRequests({
  requests,
  loading = false,
  error = null,
  searchQuery,
  statusFilter,
  onSearchChange,
  onStatusChange,
}: MoratoriumRequestsProps) {
  const { tr, formatDate, statusLabel } = useTranslation();
  const { openNewRequestModal } = useNewRequestModal();
  const [localSearch, setLocalSearch] = useState('');
  const search = searchQuery ?? localSearch;
  const setSearch = onSearchChange ?? setLocalSearch;
  const [localStatus, setLocalStatus] = useState('');
  const status = statusFilter ?? localStatus;
  const setStatus = onStatusChange ?? setLocalStatus;

  const columns: TableColumn<RequestListItem>[] = [
    {
      id: 'reference',
      label: tr('Référence', 'Reference'),
      render: (request) => (
        <Link
          className="request-reference-link"
          to={`/requests/${encodeURIComponent(request.id)}`}
          aria-label={`${tr('Voir la demande', 'View request')} ${request.reference}`}
        >
          {request.reference}
        </Link>
      ),
    },
    {
      id: 'submittedAt',
      label: tr('Soumise le', 'Submitted on'),
      render: (request) => formatDate(request.submittedAt),
    },
    {
      id: 'status',
      label: tr('Statut', 'Status'),
      render: (request) => <StatusChip status={request.status} />,
    },
  ];

  const statuses = Array.from(
    new Set(['Draft', 'Under review', 'Action required', 'Recommended', 'Approved', 'Rejected', 'Active', 'Completed', 'Overdue']),
  ).sort();

  const query = search.trim().toLowerCase();

  const filteredRequests = onSearchChange
    ? requests
    : requests?.filter((request) => {
        const matchesSearch = request.reference.toLowerCase().includes(query);
        const matchesStatus = !status || request.status === status;
        return matchesSearch && matchesStatus;
      });

  return (
    <div className="dashboard-view">
      <PageHeader
        eyebrow={tr('Portail employeur', 'Employer portal')}
        title={tr('Mes demandes', 'My requests')}
        description={tr(
          'Consultez et suivez l\'avancement de vos demandes de moratoire.',
          'Review and track your moratorium requests.',
        )}
        action={
          <button
            type="button"
            className="primary-button"
            onClick={openNewRequestModal}
          >
            {tr('+ Nouvelle demande', '+ New request')}
          </button>
        }
      />

      <section
        className="request-filters"
        aria-label={tr('Filtrer les demandes', 'Filter requests')}
      >
        <label>
          <span>{tr('Rechercher par référence', 'Search by reference')}</span>
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder={tr('Rechercher une demande', 'Search requests')}
            disabled={false}
          />
        </label>

        <label>
          <span>{tr('Statut', 'Status')}</span>
          <select value={status} onChange={(event) => setStatus(event.target.value)} disabled={false}>
            <option value="">{tr('Tous les statuts', 'All statuses')}</option>
            {statuses.map((item) => (
              <option key={item} value={item}>
                {statusLabel(item)}
              </option>
            ))}
          </select>
        </label>

        <button
          type="button"
          className="secondary-button"
          disabled={!search && !status}
          onClick={() => {
            setSearch('');
            setStatus('');
          }}
        >
          {tr('Effacer les filtres', 'Clear filters')}
        </button>
      </section>

      <DataTable
        title={tr('Demandes', 'Requests')}
        rows={filteredRequests}
        columns={columns}
        loading={loading}
        error={error}
        emptyMessage={
          query || status
            ? tr('Aucune demande ne correspond à vos filtres.', 'No requests match your filters.')
            : tr('Vous n\'avez aucune demande de moratoire.', 'You have no moratorium requests.')
        }
      />
    </div>
  );
}

