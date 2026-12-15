import { useEffect, useRef, useState } from 'react';

import {
  LockKeyhole,
  ShieldCheck,
} from 'lucide-react';

import { api } from '../../app/api';
import { useTranslation } from '../../i18n/I18nContext';

import '../../styles/roles.css';

interface RoleOption {
  id: string;
  label: string;
  description: string | null;
}

interface Permission {
  action: string;
  enabled: boolean;
  editable: boolean;
}

interface PermissionArea {
  id: string;
  label: string;
  permissions: Permission[];
}

interface RolePermissions {
  roleId: string;
  version: string;
  csrfToken: string;
  canEdit: boolean;

  actions: {
    code: string;
    label: string;
  }[];

  areas: PermissionArea[];
}

interface PermissionChange {
  areaId: string;
  action: string;
  enabled: boolean;
}

function permissionKey(areaId: string, action: string) {
  return JSON.stringify([areaId, action]);
}

function valuesFrom(data: RolePermissions) {
  const values: Record<string, boolean> = {};

  for (const area of data.areas) {
    for (const permission of area.permissions) {
      values[permissionKey(area.id, permission.action)] =
        permission.enabled;
    }
  }

  return values;
}

function errorMessage(error: unknown) {
  const isEn = typeof document !== 'undefined' && document.documentElement.lang === 'en';
  return error instanceof Error
    ? error.message
    : isEn
      ? 'Unable to complete this action.'
      : 'Impossible d\'effectuer cette action.';
}

export function Roles() {
  const { tr, roleLabel } = useTranslation();

  const roleDescriptionOf = (id: string, fallback: string | null) => {
    const map: Record<string, [string, string]> = {
      employer: [
        'Propre organisation : rédiger, soumettre, corriger, télécharger et suivre ses demandes et échéanciers.',
        'Own organization: draft, submit, correct, download and track requests and schedules.',
      ],
      agent_dt: [
        'Traite les dossiers affectés, vérifie la complétude, confronte les justificatifs, rédige les notes et prépare les projets de lettres.',
        'Handles assigned files, checks completeness, compares supporting data, drafts notes and prepares letters.',
      ],
      ce_cea: [
        'Analyse les notes de l\'AGENT (DT), émet un avis et coordonne les échanges avec le CPS.',
        'Analyses the AGENT (DT) notes, gives an opinion and coordinates exchanges with CPS.',
      ],
      s_dct: [
        'Évalue et vise les notes d\'instruction ainsi que les projets de correspondance.',
        'Assesses and endorses notes and draft letters.',
      ],
      dt: [
        'Valide les notes, signe les lettres d\'accord et de rejet et vise les projets de décision de remise gracieuse.',
        'Validates notes, signs acceptance and rejection letters, and endorses draft remission decisions.',
      ],
      dg: [
        'Rend la décision finale sur les notes de la DT et signe les décisions de remise gracieuse.',
        'Makes the final decision on DT notes and signs remission decisions.',
      ],
      cps: [
        'Émet l\'avis motivé, vérifie l\'acompte, suit l\'exécution locale des moratoires et transmet les informations de suivi.',
        'Issues the reasoned opinion, verifies deposits, follows local moratorium execution and submits tracking information.',
      ],
      administrator: [
        'Gère les comptes, les références d\'affectation et de délégation, les centres de référence, les modèles de correspondance et la configuration système.',
        'Manages accounts, assignment and delegation references, reference centres, correspondence templates and system configuration.',
      ],
    };
    const found = map[id];
    return found ? tr(found[0], found[1]) : fallback;
  };

  const areaLabelOf = (id: string, fallback: string) => {
    const map: Record<string, [string, string]> = {
      requests: ['Demandes (règles de propriété et d\'affectation applicables)', 'Requests (ownership and assignment apply)'],
      documents: ['Pièces justificatives', 'Supporting documents'],
      deposits: ['Vérification des acomptes', 'Advance verification'],
      payments: ['Plans de paiement (contrôles d\'étape et d\'autorité finale applicables)', 'Payment plans (stage and final decision actor checks apply)'],
      users: ['Comptes utilisateurs', 'Accounts'],
      centres: ['Centres CPS', 'Centres'],
      roles: ['Catalogue des rôles', 'Role catalogue'],
      reports: ['Rapports', 'Reports'],
      audit: ['Journal d\'audit', 'Audit log'],
      configuration: ['Configuration système', 'System configuration'],
      notifications: ['Notifications personnelles', 'Own notifications'],
      settings: ['Paramètres du compte', 'Own account settings'],
    };
    const found = map[id];
    return found ? tr(found[0], found[1]) : fallback;
  };

  const actionLabelOf = (code: string, fallback: string) => {
    const map: Record<string, [string, string]> = {
      view: ['Consulter', 'View'],
      create: ['Créer', 'Create'],
      edit: ['Modifier', 'Edit'],
      review: ['Instruire', 'Review'],
      decide: ['Décider', 'Decide'],
      assign: ['Affecter', 'Assign'],
      verify: ['Vérifier', 'Verify'],
      activate: ['Valider', 'Activate'],
      reconcile: ['Rapprocher', 'Reconcile'],
      'follow-up': ['Relancer', 'Follow-up'],
      export: ['Exporter', 'Export'],
    };
    const found = map[code];
    return found ? tr(found[0], found[1]) : fallback;
  };

  const [roles, setRoles] = useState<RoleOption[]>([]);
  const [rolesLoading, setRolesLoading] = useState(true);
  const [rolesError, setRolesError] = useState('');
  const [rolesRevision, setRolesRevision] = useState(0);

  const [selectedId, setSelectedId] = useState('');
  const [record, setRecord] =
    useState<RolePermissions | null>(null);

  const [values, setValues] =
    useState<Record<string, boolean>>({});

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [revision, setRevision] = useState(0);

  const [reviewing, setReviewing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [mustReload, setMustReload] = useState(false);

  const lock = useRef(false);
  const feedback = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let active = true;

    setRolesLoading(true);
    setRolesError('');

    api<{ roles: RoleOption[] }>('/admin/roles')
      .then(result => {
        if (active) setRoles(result.roles);
      })
      .catch(caught => {
        if (active) setRolesError(errorMessage(caught));
      })
      .finally(() => {
        if (active) setRolesLoading(false);
      });

    return () => {
      active = false;
    };
  }, [rolesRevision]);

  useEffect(() => {
    if (!selectedId) return;

    let active = true;

    setLoading(true);
    setError('');
    setMessage('');

    api<RolePermissions>(
      `/admin/roles/${encodeURIComponent(selectedId)}/permissions`,
    )
      .then(result => {
        if (result.roleId !== selectedId) {
          throw new Error(
            tr(
              'Le service a renvoyé des permissions pour un autre rôle.',
              'The service returned permissions for a different role.',
            ),
          );
        }

        if (!active) return;

        setRecord(result);
        setValues(valuesFrom(result));
        setMustReload(false);
        setReviewing(false);
      })
      .catch(caught => {
        if (active) setError(errorMessage(caught));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [selectedId, revision]);

  const changes: PermissionChange[] = [];

  if (record?.canEdit) {
    for (const area of record.areas) {
      for (const permission of area.permissions) {
        const value =
          values[permissionKey(area.id, permission.action)];

        if (
          permission.editable &&
          typeof value === 'boolean' &&
          value !== permission.enabled
        ) {
          changes.push({
            areaId: area.id,
            action: permission.action,
            enabled: value,
          });
        }
      }
    }
  }

  const dirty = changes.length > 0;

  const selectedRole = roles.find(
    role => role.id === selectedId,
  );

  useEffect(() => {
    if (error || message || reviewing) {
      feedback.current?.focus();
    }
  }, [error, message, reviewing]);

  useEffect(() => {
    function warnBeforeClose(event: BeforeUnloadEvent) {
      if (dirty || lock.current) {
        event.preventDefault();
        event.returnValue = '';
      }
    }

    function warnBeforeLink(event: MouseEvent) {
      if (!dirty && !lock.current) return;

      if (
        event.button !== 0 ||
        event.ctrlKey ||
        event.metaKey ||
        event.shiftKey ||
        event.altKey
      ) return;

      const link =
        event.target instanceof Element
          ? event.target.closest('a')
          : null;

      if (
        !link ||
        link.target === '_blank' ||
        link.hasAttribute('download')
      ) return;

      if (
        lock.current ||
        !window.confirm(tr('Abandonner les modifications de permissions non enregistrées ?', 'Discard your unsaved permission changes?'))
      ) {
        event.preventDefault();
        event.stopPropagation();
      }
    }

    window.addEventListener('beforeunload', warnBeforeClose);
    document.addEventListener('click', warnBeforeLink, true);

    return () => {
      window.removeEventListener('beforeunload', warnBeforeClose);
      document.removeEventListener('click', warnBeforeLink, true);
    };
  }, [dirty]);

  function chooseRole(id: string) {
    if (lock.current) return;

    if (
      dirty &&
      !window.confirm(tr('Abandonner les modifications et sélectionner un autre rôle ?', 'Discard changes and select another role?'))
    ) return;

    setRecord(null);
    setValues({});
    setError('');
    setMessage('');
    setReviewing(false);
    setMustReload(false);
    setSelectedId(id);
  }

  function cancelChanges() {
    if (!record || lock.current) return;

    setValues(valuesFrom(record));
    setReviewing(false);
    setMessage('');

    if (!mustReload) setError('');
  }

  function reloadPermissions() {
    if (lock.current) return;

    if (
      dirty &&
      !window.confirm(tr('Recharger les permissions enregistrées et abandonner vos modifications ?', 'Reload saved permissions and discard your changes?'))
    ) return;

    setRecord(null);
    setValues({});
    setReviewing(false);
    setRevision(value => value + 1);
  }

  async function saveChanges() {
    if (
      !record ||
      !record.canEdit ||
      !reviewing ||
      !dirty ||
      mustReload ||
      lock.current
    ) return;

    lock.current = true;
    setSaving(true);
    setError('');
    setMessage('');

    try {
      const result = await api<RolePermissions>(
        `/admin/roles/${encodeURIComponent(record.roleId)}/permissions`,
        {
          version: record.version,
          csrfToken: record.csrfToken,
          changes,
        },
      );

      if (result.roleId !== record.roleId) {
        throw new Error(
          tr(
            'Le résultat enregistré n\'a pas pu être vérifié. Rechargez les permissions.',
            'The saved result could not be verified. Reload permissions.',
          ),
        );
      }

      setRecord(result);
      setValues(valuesFrom(result));
      setReviewing(false);
      setMessage(tr('Permissions du rôle enregistrées.', 'Role permissions saved.'));
    } catch (caught) {
      setError(errorMessage(caught));
      setMustReload(true);
    } finally {
      lock.current = false;
      setSaving(false);
    }
  }

  return (
    <div className="roles-page">
      <header className="roles-heading">
        <p>{tr('Administration', 'Administration')}</p>
        <h1>{tr('Rôles et accès', 'Roles & access')}</h1>
        <span>
          {tr('Consultez les permissions attribuées à chaque rôle.', 'Review the permissions assigned to each role.')}
        </span>
      </header>

      <div className="roles-layout">
        <aside className="roles-card roles-selector">
          <div className="roles-symbol">
            <ShieldCheck size={28} aria-hidden="true" />
          </div>

          <h2>{tr('Sélectionner un rôle', 'Select role')}</h2>

          {rolesLoading ? (
            <p role="status">{tr('Chargement des rôles…', 'Loading roles…')}</p>
          ) : rolesError ? (
            <div role="alert">
              <p>{rolesError}</p>

              <button
                type="button"
                onClick={() =>
                  setRolesRevision(value => value + 1)
                }
              >
                {tr('Réessayer', 'Try again')}
              </button>
            </div>
          ) : (
            <>
              <label
                className="roles-sr-only"
                htmlFor="role-selection"
              >
                {tr('Rôle', 'Role')}
              </label>

              <select
                id="role-selection"
                value={selectedId}
                disabled={saving}
                onChange={event =>
                  chooseRole(event.target.value)
                }
              >
                <option value="">{tr('Sélectionner un rôle', 'Select a role')}</option>

                {roles.map(role => (
                  <option key={role.id} value={role.id}>
                    {roleLabel(role.id)}
                  </option>
                ))}
              </select>

              {roles.length === 0 && (
                <p>{tr('Aucun rôle disponible.', 'No roles are available.')}</p>
              )}

              {selectedRole && (
                <p>{roleDescriptionOf(selectedRole.id, selectedRole.description)}</p>
              )}
            </>
          )}

          <div className="roles-selector-note">
            <LockKeyhole size={17} aria-hidden="true" />

            <p>
              {tr('Les permissions protégées sont gérées par le système.', 'Protected permissions are managed by the system.')}
            </p>
          </div>
        </aside>

        <section
          className="roles-card roles-permissions"
          aria-labelledby="permissions-title"
          aria-busy={loading || saving}
        >
          <header className="roles-card-heading">
            <h2 id="permissions-title">{tr('Permissions', 'Permissions')}</h2>

            {selectedRole && (
              <span className="roles-badge">
                {roleLabel(selectedRole.id)}
              </span>
            )}
          </header>

          <div ref={feedback} tabIndex={-1}>
            {error && (
              <div className="roles-feedback roles-error" role="alert">
                <p>{error}</p>

                {mustReload && (
                  <p>
                    {tr(
                      'Rechargez les permissions enregistrées avant d\'effectuer une nouvelle modification.',
                      'Reload saved permissions before making another change.',
                    )}
                  </p>
                )}

                <button
                  type="button"
                  disabled={saving}
                  onClick={reloadPermissions}
                >
                  {tr('Recharger les permissions', 'Reload permissions')}
                </button>
              </div>
            )}

            {message && (
              <p className="roles-feedback" role="status">
                {message}
              </p>
            )}

            {reviewing && record && (
              <section className="roles-review">
                <h3>{tr('Vérifier les modifications', 'Review changes')}</h3>

                <p>
                  {tr(
                    `Ces modifications affectent les accès des utilisateurs affectés au rôle ${selectedRole ? roleLabel(selectedRole.id) : ''}.`,
                    `These changes affect access for users assigned to ${selectedRole ? roleLabel(selectedRole.id) : ''}.`,
                  )}
                </p>

                <ul>
                  {changes.map(change => {
                    const area = record.areas.find(
                      item => item.id === change.areaId,
                    );

                    const action = record.actions.find(
                      item => item.code === change.action,
                    );

                    return (
                      <li
                        key={permissionKey(
                          change.areaId,
                          change.action,
                        )}
                      >
                        <strong>
                          {change.enabled ? tr('Autoriser', 'Allow') : tr('Retirer', 'Remove')}
                        </strong>
                        {' '}
                        {action ? actionLabelOf(action.code, action.label) : change.action} — {area ? areaLabelOf(area.id, area.label) : change.areaId}
                      </li>
                    );
                  })}
                </ul>

                <div className="roles-actions">
                  <button
                    type="button"
                    disabled={saving || mustReload}
                    onClick={() => setReviewing(false)}
                  >
                    {tr('Retour à l\'édition', 'Back to editing')}
                  </button>

                  <button
                    type="button"
                    className="roles-primary"
                    disabled={saving || mustReload}
                    onClick={() => void saveChanges()}
                  >
                    {saving ? tr('Enregistrement…', 'Saving…') : tr('Confirmer les modifications', 'Confirm changes')}
                  </button>
                </div>
              </section>
            )}
          </div>

          {!selectedId ? (
            <div className="roles-empty">
              <ShieldCheck size={42} aria-hidden="true" />
              <p>{tr('Sélectionnez un rôle pour afficher ses permissions.', 'Select a role to view its permissions.')}</p>
            </div>
          ) : loading ? (
            <p className="roles-empty" role="status">
              {tr('Chargement des permissions…', 'Loading permissions…')}
            </p>
          ) : record ? (
            <>
              {!record.canEdit && (
                <p className="roles-readonly">
                  {tr('Vous pouvez consulter ces permissions mais pas les modifier.', 'You can view these permissions but cannot change them.')}
                </p>
              )}

              {record.areas.length === 0 ? (
                <p className="roles-empty">
                  {tr('Aucune permission n\'a été renvoyée pour ce rôle.', 'No permissions were returned for this role.')}
                </p>
              ) : (
                <div className="roles-table-scroll">
                  <table>
                    <caption className="roles-sr-only">
                      {tr('Permissions pour', 'Permissions for')} {selectedRole ? roleLabel(selectedRole.id) : ''}
                    </caption>

                    <thead>
                      <tr>
                        <th scope="col">{tr('Domaine', 'Area')}</th>

                        {record.actions.map(action => (
                          <th scope="col" key={action.code}>
                            {actionLabelOf(action.code, action.label)}
                          </th>
                        ))}
                      </tr>
                    </thead>

                    <tbody>
                      {record.areas.map(area => (
                        <tr key={area.id}>
                          <th scope="row">{areaLabelOf(area.id, area.label)}</th>

                          {record.actions.map(action => {
                            const permission =
                              area.permissions.find(
                                item => item.action === action.code,
                              );

                            if (!permission) {
                              return (
                                <td key={action.code}>
                                  <span aria-label={tr('Sans objet', 'Not applicable')}>—</span>
                                </td>
                              );
                            }

                            const protectedPermission =
                              !record.canEdit || !permission.editable;

                            const key = permissionKey(
                              area.id,
                              action.code,
                            );

                            return (
                              <td key={action.code}>
                                <div className="roles-cell">
                                  <input
                                    type="checkbox"
                                    aria-label={`${action.label}: ${area.label}`}
                                    checked={values[key] ?? permission.enabled}
                                    disabled={
                                      protectedPermission ||
                                      saving ||
                                      reviewing ||
                                      mustReload
                                    }
                                    onChange={event => {
                                      const enabled = event.target.checked;

                                      setValues(current => ({
                                        ...current,
                                        [key]: enabled,
                                      }));

                                      setMessage('');
                                    }}
                                  />

                                  {protectedPermission && (
                                    <span title={tr('Permission en lecture seule', 'Read-only permission')}>
                                      <LockKeyhole
                                        size={13}
                                        aria-hidden="true"
                                      />
                                      <span className="roles-sr-only">
                                        {tr('Lecture seule', 'Read-only')}
                                      </span>
                                    </span>
                                  )}
                                </div>
                              </td>
                            );
                          })}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {!reviewing && (
                <footer className="roles-footer">
                  <span role="status">
                    {dirty
                      ? `${changes.length} ${tr('modification(s) non enregistrée(s)', 'unsaved changes')}`
                      : tr('Aucune modification en attente', 'No unsaved changes')}
                  </span>

                  <div className="roles-actions">
                    <button
                      type="button"
                      disabled={!dirty || saving}
                      onClick={cancelChanges}
                    >
                      {tr('Annuler', 'Cancel')}
                    </button>

                    <button
                      type="button"
                      className="roles-primary"
                      disabled={
                        !dirty ||
                        !record.canEdit ||
                        saving ||
                        mustReload
                      }
                      onClick={() => {
                        setError('');
                        setReviewing(true);
                      }}
                    >
                      {tr('Vérifier les modifications', 'Review changes')}
                    </button>
                  </div>
                </footer>
              )}
            </>
          ) : null}
        </section>
      </div>
    </div>
  );
}