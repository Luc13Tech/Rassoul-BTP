import { useCallback, useEffect, useState } from 'react';
import Icon from '../../components/Icon.jsx';
import { get, post, put, del, errorText } from '../api.js';
import { PageHead, Spinner, Badge, Modal, Pagination, Empty, useToast, useConfirm, fmtDateTime } from '../kit.jsx';

const ROLE = { superadmin: 'Super-administrateur', editor: 'Éditeur' };

/** Mot de passe aléatoire robuste proposé à la création */
export function strongPassword() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789';
  const arr = new Uint32Array(14);
  crypto.getRandomValues(arr);
  let p = Array.from(arr, (n) => chars[n % chars.length]).join('');
  p = `${p.slice(0, 11)}A7b`;
  return p;
}

export function Admins({ me }) {
  const toast = useToast();
  const confirm = useConfirm();
  const [items, setItems] = useState(null);
  const [form, setForm] = useState(null);
  const [reset, setReset] = useState(null);

  const load = useCallback(() => {
    get('/admin/admins')
      .then((d) => setItems(d.items))
      .catch((err) => toast(errorText(err), 'error'));
  }, [toast]);
  useEffect(load, [load]);

  const create = async (e) => {
    e.preventDefault();
    try {
      await post('/admin/admins', form);
      toast('Compte créé — communiquez le mot de passe provisoire à la personne');
      setForm(null);
      load();
    } catch (err) {
      toast(errorText(err), 'error');
    }
  };

  const update = async (a, body) => {
    try {
      await put(`/admin/admins/${a.id}`, body);
      toast('Compte mis à jour');
      load();
    } catch (err) {
      toast(errorText(err), 'error');
    }
  };

  const remove = async (a) => {
    if (!(await confirm({ title: 'Supprimer ce compte ?', message: `${a.name} (${a.email}) ne pourra plus se connecter.`, danger: true, confirmLabel: 'Supprimer' }))) return;
    try {
      await del(`/admin/admins/${a.id}`);
      toast('Compte supprimé');
      load();
    } catch (err) {
      toast(errorText(err), 'error');
    }
  };

  const doReset = async (e) => {
    e.preventDefault();
    try {
      await post(`/admin/admins/${reset.id}/reset-password`, { password: reset.password });
      toast('Mot de passe réinitialisé — à changer à la prochaine connexion');
      setReset(null);
    } catch (err) {
      toast(errorText(err), 'error');
    }
  };

  return (
    <>
      <PageHead
        title="Administrateurs"
        subtitle="Le super-administrateur gère tout ; l’éditeur modifie le contenu, les demandes et les factures, sans gérer les comptes."
        actions={
          <button type="button" className="a-btn a-btn--primary" onClick={() => setForm({ name: '', email: '', role: 'editor', password: strongPassword() })}>
            <Icon name="plus" size={18} /> Nouveau compte
          </button>
        }
      />
      {!items ? (
        <Spinner />
      ) : (
        <ul className="a-rows">
          {items.map((a) => (
            <li key={a.id} className={`a-row ${a.active ? '' : 'is-hidden'}`}>
              <div className="a-row__avatar">{a.name.slice(0, 1).toUpperCase()}</div>
              <div className="a-row__main">
                <strong>
                  {a.name} {String(a.id) === String(me.id) && <small className="a-ref">(vous)</small>}
                </strong>
                <span>
                  {a.email} · dernière connexion : {a.lastLoginAt ? fmtDateTime(a.lastLoginAt) : 'jamais'}
                </span>
              </div>
              <div className="a-row__meta">
                <Badge tone={a.role === 'superadmin' ? 'accent' : 'neutral'}>{ROLE[a.role]}</Badge>
                {!a.active && <Badge tone="muted">Désactivé</Badge>}
                {a.mustChangePassword && <Badge tone="warn">Mot de passe provisoire</Badge>}
              </div>
              {String(a.id) !== String(me.id) && (
                <div className="a-row__actions">
                  <select className="a-select a-select--sm" value={a.role} onChange={(e) => update(a, { role: e.target.value })} aria-label="Rôle">
                    <option value="editor">Éditeur</option>
                    <option value="superadmin">Super-admin</option>
                  </select>
                  <button type="button" className="a-icon-btn" title={a.active ? 'Désactiver' : 'Réactiver'} onClick={() => update(a, { active: !a.active })}>
                    <Icon name={a.active ? 'close' : 'check'} size={16} />
                  </button>
                  <button type="button" className="a-icon-btn" title="Réinitialiser le mot de passe" onClick={() => setReset({ id: a.id, name: a.name, password: strongPassword() })}>
                    <Icon name="crown" size={16} />
                  </button>
                  <button type="button" className="a-icon-btn a-icon-btn--danger" title="Supprimer" onClick={() => remove(a)}>
                    <Icon name="trash" size={16} />
                  </button>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}

      {form && (
        <Modal title="Nouveau compte" onClose={() => setForm(null)}>
          <form className="a-stack" onSubmit={create} noValidate>
            <label className="a-control">
              <span className="a-label">Nom</span>
              <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required maxLength={80} />
            </label>
            <label className="a-control">
              <span className="a-label">E-mail</span>
              <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required />
            </label>
            <label className="a-control">
              <span className="a-label">Rôle</span>
              <select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
                <option value="editor">Éditeur</option>
                <option value="superadmin">Super-administrateur</option>
              </select>
            </label>
            <label className="a-control">
              <span className="a-label">Mot de passe provisoire</span>
              <input value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} className="a-mono" />
              <span className="a-hint">12 caractères minimum avec majuscule, minuscule et chiffre. La personne devra le changer à sa première connexion.</span>
            </label>
            <button type="submit" className="a-btn a-btn--primary">
              Créer le compte
            </button>
          </form>
        </Modal>
      )}

      {reset && (
        <Modal title={`Nouveau mot de passe — ${reset.name}`} onClose={() => setReset(null)}>
          <form className="a-stack" onSubmit={doReset} noValidate>
            <label className="a-control">
              <span className="a-label">Mot de passe provisoire</span>
              <input value={reset.password} onChange={(e) => setReset({ ...reset, password: e.target.value })} className="a-mono" />
              <span className="a-hint">Toutes ses sessions ouvertes seront fermées.</span>
            </label>
            <button type="submit" className="a-btn a-btn--primary">
              Réinitialiser
            </button>
          </form>
        </Modal>
      )}
    </>
  );
}

export function Logs() {
  const toast = useToast();
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);
  useEffect(() => {
    get(`/admin/logs?page=${page}`)
      .then(setData)
      .catch((err) => toast(errorText(err), 'error'));
  }, [page, toast]);
  return (
    <>
      <PageHead title="Journal d’activité" subtitle="Qui a fait quoi, et quand. Conservé un an." />
      {!data ? (
        <Spinner />
      ) : !data.items.length ? (
        <Empty>Aucune activité.</Empty>
      ) : (
        <>
          <div className="a-table-wrap">
            <table className="a-table a-table--compact">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Compte</th>
                  <th>Action</th>
                  <th>Élément</th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((l) => (
                  <tr key={l._id}>
                    <td>{fmtDateTime(l.createdAt)}</td>
                    <td>{l.adminEmail}</td>
                    <td>
                      <Badge tone={l.action === 'suppression' || l.action === 'annulation' ? 'danger' : 'neutral'}>{l.action}</Badge>
                    </td>
                    <td>
                      {l.entity}
                      {l.label ? ` — ${l.label}` : ''}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination page={data.page} pages={data.pages} onPage={setPage} />
        </>
      )}
    </>
  );
}
