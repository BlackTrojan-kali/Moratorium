import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from '../../i18n/I18nContext';
import { Frame, Load, useData, useWrite } from './common';

export function RoleCatalogue() {
  const { tr, roleLabel } = useTranslation();
  const s = useData<{ roles: { code: string; description: string }[]; policy: string }>('/admin/roles');
  return (
    <Frame title={tr('Rôles et accès', 'Roles & access')}>
      <Load state={s} />
      {s.data && (
        <section className="panel">
          <p>
            {tr(
              'Un rôle acteur par compte. Les permissions sont appliquées par le serveur ; les administrateurs n\'héritent pas des droits de décision opérationnelle ou CPS.',
              s.data.policy,
            )}
          </p>
          <table>
            <thead>
              <tr>
                <th>{tr('Rôle', 'Role')}</th>
                <th>{tr('Permissions et périmètre', 'Permissions and scope')}</th>
              </tr>
            </thead>
            <tbody>
              {s.data.roles.map(r => (
                <tr key={r.code}>
                  <th>{roleLabel(r.code)}</th>
                  <td>{r.description}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p>
            <Link to="/admin/users">
              {tr('Créer et gérer les comptes attribués par rôle', 'Create and manage role-assigned accounts')}
            </Link>
          </p>
        </section>
      )}
    </Frame>
  );
}

type Config = { version: number; grace_days: number | null; support_contact: string };

export function SystemConfiguration() {
  const { tr } = useTranslation();
  const s = useData<Config>('/admin/config');
  return (
    <Frame
      title={tr('Paramètres système', 'System settings')}
      description={tr(
        'Enregistrez le délai de grâce approuvé avant le rapprochement des échéances impayées.',
        'Record the approved recovery grace period before reconciling missed instalments.',
      )}
    >
      <Load state={s} />
      {s.data && <ConfigForm key={s.data.version} data={s.data} reload={s.reload} />}
    </Frame>
  );
}

function ConfigForm({ data, reload }: { data: Config; reload: () => void }) {
  const { tr } = useTranslation();
  const [days, setDays] = useState(data.grace_days === null ? '' : String(data.grace_days));
  const [contact, setContact] = useState(data.support_contact);
  const [basis, setBasis] = useState('');
  const w = useWrite(reload);

  return (
    <form
      className="panel"
      onSubmit={e => {
        e.preventDefault();
        void w.write('/admin/config', {
          version: data.version,
          grace_days: Number(days),
          support_contact: contact,
          basis,
        });
      }}
    >
      {w.feedback}
      <fieldset disabled={w.disabled}>
        <label>
          {tr('Délai de grâce approuvé (jours)', 'Approved grace period (days)')}
          <input type="number" required min="0" max="365" value={days} onChange={e => setDays(e.target.value)} />
        </label>
        <label>
          {tr('Contact d\'assistance', 'Support contact')}
          <input maxLength={300} value={contact} onChange={e => setContact(e.target.value)} />
        </label>
        <label>
          {tr('Référence d\'autorité ou de politique', 'Authority or policy reference')}
          <input required maxLength={500} value={basis} onChange={e => setBasis(e.target.value)} />
        </label>
        <button>{tr('Enregistrer la configuration', 'Save configuration')}</button>
      </fieldset>
      <p>
        {tr(
          'Trois échéances distinctes impayées après le délai de grâce configuré clôturent un plan en défaut dès que le CPS confirme un rapprochement comptable complet. Le transfert au contentieux externe relève du service compétent.',
          'Three distinct missed instalments after the configured grace period close a plan for default when CPS confirms a complete accounting reconciliation. External legal referral must be handled by the responsible office.',
        )}
      </p>
    </form>
  );
}

type Centre = { id: string; code: string; name: string; active: boolean; version: number };
type EmployerCentre = { id: string; name: string; cnps_number: string; centre_id: string | null; version: number };

export function CentreAssignments() {
  const { tr, roleLabel } = useTranslation();
  const s = useData<{ items: Centre[]; employers: EmployerCentre[]; staff: (EmployerCentre & { role: string })[] }>('/admin/reference-data');
  return (
    <section className="panel">
      <h2>{tr('Rattachement des employeurs aux centres', 'Employer centre assignments')}</h2>
      <Load state={s} />
      {s.data?.employers.map(e => (
        <EmployerCentreForm key={e.id + ':' + e.version} employer={e} centres={s.data!.items} reload={s.reload} />
      ))}
      <h2>{tr('Rattachement du personnel aux centres', 'Staff centre assignments')}</h2>
      {s.data?.staff.map(e => (
        <EmployerCentreForm
          key={e.id + ':' + e.version}
          employer={{ ...e, cnps_number: roleLabel(e.role) }}
          centres={s.data!.items}
          reload={s.reload}
          staff
        />
      ))}
    </section>
  );
}

function EmployerCentreForm({
  employer,
  centres,
  reload,
  staff = false,
}: {
  employer: EmployerCentre;
  centres: Centre[];
  reload: () => void;
  staff?: boolean;
}) {
  const { tr } = useTranslation();
  const [id, setId] = useState(employer.centre_id || '');
  const w = useWrite(reload);

  return (
    <form
      onSubmit={e => {
        e.preventDefault();
        void w.write('/admin/reference-data', {
          operation: staff ? 'assign-staff' : 'assign-employer',
          employerId: employer.id,
          userId: employer.id,
          version: employer.version,
          centreId: id,
        });
      }}
    >
      {w.feedback}
      <fieldset className="actor-actions" disabled={w.disabled}>
        <label>
          {employer.name} · {employer.cnps_number}
          <select value={id} onChange={e => setId(e.target.value)}>
            <option value="">{tr('Non rattaché', 'Unassigned')}</option>
            {centres
              .filter(c => c.active || c.id === employer.centre_id)
              .map(c => (
                <option key={c.id} value={c.id}>
                  {c.name}{c.active ? '' : ` (${tr('inactif', 'inactive')})`}
                </option>
              ))}
          </select>
        </label>
        <button>{tr('Enregistrer l\'affectation', 'Save assignment')}</button>
      </fieldset>
    </form>
  );
}

export function ReferenceData() {
  const { tr } = useTranslation();
  const s = useData<{ items: Centre[] }>('/admin/reference-data');
  const [selected, setSelected] = useState<Centre | null>(null);

  return (
    <Frame
      title={tr('Centres de référence', 'Reference centres')}
      description={tr(
        'Maintenez le référentiel des centres. L\'affectation du circuit et la délégation juridique restent explicites sur chaque demande.',
        'Maintain the centre directory. Workflow assignment and legal delegation remain explicit on each request.',
      )}
    >
      <Load state={s} />
      <section className="panel">
        <table>
          <thead>
            <tr>
              <th>{tr('Code', 'Code')}</th>
              <th>{tr('Nom', 'Name')}</th>
              <th>{tr('Statut', 'Status')}</th>
              <th>{tr('Action', 'Action')}</th>
            </tr>
          </thead>
          <tbody>
            {s.data?.items.map(c => (
              <tr key={c.id}>
                <td>{c.code}</td>
                <td>{c.name}</td>
                <td>{c.active ? tr('Actif', 'Active') : tr('Inactif', 'Inactive')}</td>
                <td>
                  <button onClick={() => setSelected(c)}>{tr('Modifier', 'Edit')}</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <button onClick={() => setSelected(null)}>{tr('Nouveau centre', 'New centre')}</button>
      </section>
      <CentreForm
        key={selected?.id + ':' + selected?.version}
        data={selected}
        reload={() => {
          setSelected(null);
          s.reload();
        }}
      />
      <CentreAssignments key={s.data?.items.map(c => c.id + ':' + c.version).join(',')} />
    </Frame>
  );
}

function CentreForm({ data, reload }: { data: Centre | null; reload: () => void }) {
  const { tr } = useTranslation();
  const [code, setCode] = useState(data?.code || '');
  const [name, setName] = useState(data?.name || '');
  const [active, setActive] = useState(data?.active ?? true);
  const w = useWrite(reload);

  return (
    <form
      className="panel"
      onSubmit={e => {
        e.preventDefault();
        void w.write('/admin/reference-data', { id: data?.id, version: data?.version, code, name, active });
      }}
    >
      <h2>{data ? tr('Modifier le centre', 'Edit centre') : tr('Nouveau centre', 'New centre')}</h2>
      {w.feedback}
      <fieldset disabled={w.disabled}>
        <label>
          {tr('Code du centre', 'Centre code')}
          <input required maxLength={40} value={code} onChange={e => setCode(e.target.value)} />
        </label>
        <label>
          {tr('Nom du centre', 'Centre name')}
          <input required maxLength={160} value={name} onChange={e => setName(e.target.value)} />
        </label>
        <label className="actor-check">
          <input type="checkbox" checked={active} onChange={e => setActive(e.target.checked)} />
          {tr('Actif', 'Active')}
        </label>
        <button>{tr('Enregistrer le centre', 'Save centre')}</button>
      </fieldset>
    </form>
  );
}

type Template = { code: string; title: string; body: string; version: number };

export function Templates() {
  const { tr } = useTranslation();
  const s = useData<{ items: Template[] }>('/admin/templates');
  return (
    <Frame
      title={tr('Modèles de correspondance', 'Correspondence templates')}
      description={tr(
        'Ces modèles génèrent des documents vérifiables ; ils n\'appliquent pas de signature électronique et n\'envoient pas de messages.',
        'These generate reviewable records; they do not apply an electronic signature or send messages.',
      )}
    >
      <Load state={s} />
      {s.data?.items.map(t => (
        <TemplateForm key={t.code + ':' + t.version} data={t} reload={s.reload} />
      ))}
    </Frame>
  );
}

function TemplateForm({ data, reload }: { data: Template; reload: () => void }) {
  const { tr } = useTranslation();
  const [title, setTitle] = useState(data.title);
  const [body, setBody] = useState(data.body);
  const w = useWrite(reload);

  return (
    <form
      className="panel"
      onSubmit={e => {
        e.preventDefault();
        void w.write('/admin/templates', { ...data, title, body });
      }}
    >
      <h2>{data.code}</h2>
      {w.feedback}
      <fieldset disabled={w.disabled}>
        <label>
          {tr('Titre', 'Title')}
          <input required maxLength={160} value={title} onChange={e => setTitle(e.target.value)} />
        </label>
        <label>
          {tr('Corps du texte', 'Body')}
          <textarea required maxLength={6000} value={body} onChange={e => setBody(e.target.value)} />
        </label>
        <p>
          {tr('Champs disponibles :', 'Available fields:')}{' '}
          {'{{reference}}, {{employer}}, {{date}}, {{grounds}}, {{amount}}, {{deadline}}'}
        </p>
        <button>{tr('Enregistrer le modèle', 'Save template')}</button>
      </fieldset>
    </form>
  );
}

export function WorkflowRules() {
  const { tr } = useTranslation();
  const s = useData<{ rules: { name: string; value: string }[] }>('/admin/workflow-rules');

  const localizeRule = (rule: { name: string; value: string }) => {
    const map: Record<string, { name: [string, string]; value: [string, string] }> = {
      'Request access': {
        name: ['Accès aux demandes', 'Request access'],
        value: [
          'Les employeurs consultent leur organisation ; les agents DT et acteurs décisionnaires consultent les dossiers qui leur sont affectés ; les administrateurs et le CPS voient les dossiers soumis dans leur périmètre d\'autorité.',
          rule.value,
        ],
      },
      'Duration routing': {
        name: ['Orientation selon la durée', 'Duration routing'],
        value: [
          '1–6 mois : Centre (CPS) ; 7–11 mois : Régional ; 13+ mois : Direction Technique. Exactement 12 mois exige un choix explicite (Régional ou Technique) avec référence d\'autorité.',
          rule.value,
        ],
      },
      'Remission routing': {
        name: ['Orientation des remises gracieuses', 'Remission routing'],
        value: [
          'Les demandes incluant une remise gracieuse sont orientées vers le Directeur Général (DG). L\'orientation ne vaut pas octroi de la remise de pénalités.',
          rule.value,
        ],
      },
      'Approval order': {
        name: ['Ordre de la chaîne d\'approbation', 'Approval order'],
        value: [
          'La chaîne mobilise CE / CEA, S-DCT, DT et DG selon le circuit. Seule l\'étape active peut statuer. Un retour réinitialise les visas préalables.',
          rule.value,
        ],
      },
      Advance: {
        name: ['Acompte obligatoire', 'Advance'],
        value: [
          'Le CPS doit vérifier un acompte d\'au moins 30 % de la dette déclarée avant toute approbation de la demande.',
          rule.value,
        ],
      },
      Schedule: {
        name: ['Échéancier de paiement', 'Schedule'],
        value: [
          'Le CPS propose le solde restant et les dates d\'échéance ; l\'autorité de décision finale affectée valide l\'échéancier.',
          rule.value,
        ],
      },
      'Default monitoring': {
        name: ['Suivi des défauts de paiement', 'Default monitoring'],
        value: [
          'Le CPS vérifie une période comptable complète. Trois échéances distinctes impayées après le délai de grâce configuré clôturent le plan en défaut.',
          rule.value,
        ],
      },
    };
    const found = map[rule.name];
    return found
      ? { name: tr(found.name[0], found.name[1]), value: tr(found.value[0], found.value[1]) }
      : rule;
  };

  return (
    <Frame
      title={tr('Règles de circuit', 'Workflow rules')}
      description={tr(
        'Politique appliquée et processus d\'affectation. La délégation juridique est enregistrée sur chaque demande.',
        'The enforced policy and assignment process. Legal delegation is recorded for each request.',
      )}
    >
      <Load state={s} />
      <section className="panel">
        {s.data?.rules.map(raw => {
          const r = localizeRule(raw);
          return (
            <div key={raw.name}>
              <h2>{r.name}</h2>
              <p>{r.value}</p>
            </div>
          );
        })}
        <Link to="/requests">{tr('Affecter les demandes soumises', 'Assign submitted requests')}</Link>
        <p>
          <Link to="/admin/settings">
            {tr('Configurer le délai de grâce approuvé', 'Configure approved recovery grace period')}
          </Link>
        </p>
      </section>
    </Frame>
  );
}
