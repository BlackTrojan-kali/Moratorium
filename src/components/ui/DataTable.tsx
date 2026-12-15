import type { ReactNode } from 'react';
import { useTranslation } from '../../i18n/I18nContext';

export interface TableColumn<T> {
  id: string;
  label: string;
  render: (row: T) => ReactNode;
}

interface DataTableProps<T extends { id: string }> {
  title?: string;
  rows?: T[];
  columns?: TableColumn<T>[];
  loading?: boolean;
  error?: string | null;
  emptyMessage?: string;
}

export function DataTable<T extends { id: string }>({
  title,
  rows,
  columns = [],
  loading = false,
  error = null,
  emptyMessage,
}: DataTableProps<T>) {
  const { tr } = useTranslation();
  const resolvedTitle = title ?? tr('Enregistrements récents', 'Recent records');
  const resolvedEmpty = emptyMessage ?? tr('Aucun enregistrement trouvé.', 'No records found.');

  let message: string | null = null;

  if (loading) {
    message = tr('Chargement…', 'Loading…');
  } else if (error) {
    message = tr('Impossible de charger les enregistrements.', 'Unable to load records.');
  } else if (rows === undefined) {
    message = tr('Données indisponibles.', 'Data unavailable.');
  } else if (rows.length === 0) {
    message = resolvedEmpty;
  }

  return (
    <section className="panel table-panel" aria-busy={loading}>
      <div className="panel-header">
        <h2>{resolvedTitle}</h2>
      </div>

      {message ? (
        <div className="employer-empty-panel">
          <p role={error ? 'alert' : 'status'}>{message}</p>
        </div>
      ) : (
        <div className="table-scroll">
          <table aria-label={resolvedTitle}>
            <thead>
              <tr>
                {columns.map((column) => (
                  <th key={column.id} scope="col">
                    {column.label}
                  </th>
                ))}
              </tr>
            </thead>

            <tbody>
              {rows?.map((row) => (
                <tr key={row.id}>
                  {columns.map((column) => (
                    <td key={column.id}>
                      {column.render(row)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}