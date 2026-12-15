import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { BellRing, CheckCheck, RefreshCw } from 'lucide-react';

import { useNotifications } from '../../app/NotificationsContext';
import { useTranslation } from '../../i18n/I18nContext';

type Filter = 'all' | 'unread';

export function NotificationsPage() {
  const { tr, formatDateTime } = useTranslation();
  const {
    items,
    unreadCount,
    loading,
    error,
    reload,
    markRead,
    markAllRead,
  } = useNotifications();

  const [filter, setFilter] = useState<Filter>('all');

  const visible = useMemo(
    () => (filter === 'unread' ? items.filter(item => !item.readAt) : items),
    [items, filter],
  );

  return (
    <div className="page">
      <header className="page-heading">
        <p className="page-heading-eyebrow">{tr('Votre espace', 'Your workspace')}</p>
        <h1>{tr('Notifications', 'Notifications')}</h1>
        <p>
          {tr(
            'Mises à jour concernant vos demandes, acomptes et décisions. Ouvrir une notification affiche le dossier associé.',
            'Updates about your requests, deposits and decisions. Opening a notification shows the request it belongs to.',
          )}
        </p>
      </header>

      <div className="page-actions" style={{ marginBottom: 22 }}>
        <button
          type="button"
          className="page-button"
          aria-pressed={filter === 'all'}
          onClick={() => setFilter('all')}
        >
          {tr('Toutes', 'All')} ({items.length})
        </button>

        <button
          type="button"
          className="page-button"
          aria-pressed={filter === 'unread'}
          onClick={() => setFilter('unread')}
        >
          {tr('Non lues', 'Unread')} ({unreadCount})
        </button>

        <span style={{ flex: 1 }} />

        <button
          type="button"
          className="page-button"
          onClick={reload}
          disabled={loading}
        >
          <RefreshCw size={15} aria-hidden="true" />
          <span style={{ marginLeft: 6 }}>{tr('Actualiser', 'Refresh')}</span>
        </button>

        <button
          type="button"
          className="page-button page-button-primary"
          onClick={() => void markAllRead()}
          disabled={unreadCount === 0}
        >
          {tr('Tout marquer comme lu', 'Mark all as read')}
        </button>
      </div>

      <section className="page-card" aria-busy={loading}>
        <div className="page-card-heading">
          <h2>
            {filter === 'unread'
              ? tr('Notifications non lues', 'Unread notifications')
              : tr('Toutes les notifications', 'All notifications')}
          </h2>
        </div>

        {loading && (
          <p className="page-state" role="status">
            {tr('Chargement de vos notifications…', 'Loading your notifications…')}
          </p>
        )}

        {!loading && error && (
          <div className="page-empty">
            <p className="page-alert" role="alert">
              {error}
            </p>

            <button type="button" className="page-button" onClick={reload}>
              {tr('Réessayer', 'Try again')}
            </button>
          </div>
        )}

        {!loading && !error && visible.length === 0 && (
          <div className="page-empty">
            <p className="page-state" role="status">
              {filter === 'unread'
                ? tr('Vous n\'avez aucune notification non lue.', 'You have no unread notifications.')
                : tr(
                    'Vous n\'avez encore aucune notification. Les décisions et affectations apparaîtront ici.',
                    'You have no notifications yet. Decisions and assignments will appear here.',
                  )}
            </p>

            {filter === 'unread' && items.length > 0 && (
              <button
                type="button"
                className="page-button"
                onClick={() => setFilter('all')}
              >
                {tr('Afficher toutes les notifications', 'Show all notifications')}
              </button>
            )}
          </div>
        )}

        {visible.length > 0 && (
          <ul className="page-list">
            {visible.map(item => (
              <li
                key={item.id}
                className={`page-row notification-row${item.readAt ? '' : ' unread'}`}
              >
                <span className="page-row-icon">
                  <BellRing size={19} aria-hidden="true" />
                </span>

                <div className="page-row-copy">
                  <strong>
                    {item.title ?? tr('Mise à jour du dossier', 'Request update')}
                    {!item.readAt && (
                      <span className="page-badge">{tr('Nouveau', 'New')}</span>
                    )}
                  </strong>

                  <span>{item.message}</span>

                  <span className="notification-time">
                    {formatDateTime(item.createdAt)}
                  </span>
                </div>

                <div className="page-actions">
                  {item.requestId && (
                    <Link
                      className="page-button"
                      to={`/requests/${item.requestId}`}
                      onClick={() => void markRead(item.id)}
                    >
                      {tr('Ouvrir', 'Open')}
                    </Link>
                  )}

                  {!item.readAt && (
                    <button
                      type="button"
                      className="page-button"
                      onClick={() => void markRead(item.id)}
                    >
                      <CheckCheck size={15} aria-hidden="true" />
                      <span style={{ marginLeft: 6 }}>{tr('Marquer comme lu', 'Mark read')}</span>
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
