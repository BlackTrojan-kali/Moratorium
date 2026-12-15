import { downloadUrl } from '../../features/requests/requestTypes';
import { useState } from 'react';

import { PageHeader } from '../../components/ui/PageHeader';
import {
  DataTable,
  type TableColumn,
} from '../../components/ui/DataTable';
import { useTranslation } from '../../i18n/I18nContext';
import type { DocumentListItem } from '../../types/domain';

interface DocumentsProps {
  documents?: DocumentListItem[];
  loading?: boolean;
  error?: string | null;
}

function formatSize(bytes: number | null, tr: (fr: string, en: string) => string): string {
  if (bytes === null || !Number.isFinite(bytes) || bytes < 0) {
    return '—';
  }

  if (bytes < 1024) return `${bytes} ${tr('o', 'B')}`;

  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} ${tr('Kio', 'KiB')}`;
  }

  return `${(bytes / (1024 * 1024)).toFixed(1)} ${tr('Mio', 'MiB')}`;
}

export function Documents({
  documents,
  loading = false,
  error = null,
}: DocumentsProps) {
  const { tr, formatDate } = useTranslation();
  const [search, setSearch] = useState('');
  const query = search.trim().toLowerCase();

  const columns: TableColumn<DocumentListItem>[] = [
    {
      id: 'fileName',
      label: tr('Document', 'Document'),
      render: (document) => <a href={downloadUrl(document.id)}>{document.fileName}</a>,
    },
    {
      id: 'requestReference',
      label: tr('Référence de demande', 'Request reference'),
      render: (document) => document.requestReference ?? '—',
    },
    {
      id: 'uploadedAt',
      label: tr('Téléversé le', 'Uploaded on'),
      render: (document) => formatDate(document.uploadedAt),
    },
    {
      id: 'sizeBytes',
      label: tr('Taille du fichier', 'File size'),
      render: (document) => formatSize(document.sizeBytes, tr),
    },
  ];

  const filteredDocuments = documents?.filter((document) => {
    return (
      document.fileName.toLowerCase().includes(query) ||
      (document.requestReference ?? '').toLowerCase().includes(query)
    );
  });

  const dataAvailable =
    documents !== undefined && !loading && !error;

  return (
    <div className="dashboard-view">
      <PageHeader
        eyebrow={tr('Portail employeur', 'Employer portal')}
        title={tr('Documents', 'Documents')}
        description={tr(
          'Retrouvez les pièces justificatives associées à vos demandes de moratoire.',
          'Find documents associated with your moratorium requests.',
        )}
      />

      <section
        className="request-filters"
        aria-label={tr('Filtrer les documents', 'Filter documents')}
      >
        <label>
          <span>{tr('Rechercher par nom de fichier ou référence', 'Search by filename or request reference')}</span>

          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder={tr('Rechercher un document', 'Search documents')}
            disabled={!dataAvailable}
          />
        </label>

        <button
          type="button"
          className="secondary-button"
          onClick={() => setSearch('')}
          disabled={!search}
        >
          {tr('Effacer la recherche', 'Clear search')}
        </button>
      </section>

      <DataTable
        title={tr('Vos documents', 'Your documents')}
        rows={filteredDocuments}
        columns={columns}
        loading={loading}
        error={error}
        emptyMessage={
          query
            ? tr('Aucun document ne correspond à votre recherche.', 'No documents match your search.')
            : tr('Aucun document trouvé.', 'No documents found.')
        }
      />
    </div>
  );
}
