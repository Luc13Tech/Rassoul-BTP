import { useCallback, useEffect, useState } from 'react';
import Icon from '../../components/Icon.jsx';
import { useRouter } from '../../lib/router.jsx';
import { whatsappLink, telLink } from '../../lib/format.js';
import { get, patch, del, errorText, AdminError } from '../api.js';
import { API_URL } from '../../lib/api.js';
import { ADMIN_BASE } from '../config.js';
import { PageHead, Spinner, Badge, Empty, Modal, Pagination, useToast, useConfirm, fmtDateTime } from '../kit.jsx';

export const TYPE_LABEL = { inscription: 'Inscription formation', devis: 'Demande de devis', contact: 'Message' };
export const STATUS = {
  nouveau: { label: 'Nouveau', tone: 'accent' },
  lu: { label: 'Lu', tone: 'neutral' },
  traite: { label: 'Traité', tone: 'success' },
  archive: { label: 'Archivé', tone: 'muted' },
};

export default function Messages() {
  const toast = useToast();
  const confirm = useConfirm();
  const { query, navigate } = useRouter();
  const type = query.get('type') || '';
  const status = query.get('status') || '';
  const openId = query.get('id');
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);
  const [current, setCurrent] = useState(null);

  const setFilter = (k, v) => {
    const p = new URLSearchParams(query);
    if (v) p.set(k, v);
    else p.delete(k);
    p.delete('id');
    setPage(1);
    navigate(`${ADMIN_BASE}/demandes${p.toString() ? `?${p}` : ''}`, { replace: true, scroll: false });
  };

  const load = useCallback(() => {
    const p = new URLSearchParams({ page: String(page) });
    if (type) p.set('type', type);
    if (status) p.set('status', status);
    if (q) p.set('q', q);
    get(`/admin/messages?${p}`)
      .then(setData)
      .catch((err) => toast(errorText(err), 'error'));
  }, [page, type, status, q, toast]);

  useEffect(() => {
    const t = setTimeout(load, q ? 300 : 0);
    return () => clearTimeout(t);
  }, [load, q]);

  useEffect(() => {
    if (!openId) return;
    get(`/admin/messages/${openId}`)
      .then((d) => setCurrent(d.item))
      .catch((err) => toast(errorText(err), 'error'));
  }, [openId, toast]);

  const open = async (m) => {
    try {
      const d = await get(`/admin/messages/${m._id}`);
      setCurrent(d.item);
      setData((s) => s && { ...s, items: s.items.map((x) => (x._id === m._id ? { ...x, status: d.item.status } : x)) });
    } catch (err) {
      toast(errorText(err), 'error');
    }
  };

  const update = async (patchBody) => {
    try {
      const d = await patch(`/admin/messages/${current._id}`, patchBody);
      setCurrent(d.item);
      setData((s) => s && { ...s, items: s.items.map((x) => (x._id === d.item._id ? d.item : x)) });
      toast('Demande mise à jour');
    } catch (err) {
      toast(errorText(err), 'error');
    }
  };

  const remove = async () => {
    const ok = await confirm({ title: 'Supprimer cette demande ?', message: `${current.reference} — ${current.name}. Cette action est définitive.`, danger: true, confirmLabel: 'Supprimer' });
    if (!ok) return;
    try {
      await del(`/admin/messages/${current._id}`);
      setCurrent(null);
      load();
      toast('Demande supprimée');
    } catch (err) {
      toast(errorText(err), 'error');
    }
  };

  const exportCsv = async () => {
    const p = new URLSearchParams();
    if (type) p.set('type', type);
    if (status) p.set('status', status);
    try {
      const res = await fetch(`${API_URL}/api/admin/messages/export.csv?${p}`, { credentials: 'include', headers: { 'X-Requested-With': 'XMLHttpRequest' } });
      if (!res.ok) throw new AdminError(res.status, 'Export impossible.');
      const blob = await res.blob();
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `demandes-rassoul-btp-${new Date().toISOString().slice(0, 10)}.csv`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 3000);
    } catch (err) {
      toast(errorText(err), 'error');
    }
  };

  return (
    <>
      <PageHead
        title="Demandes"
        subtitle="Inscriptions aux formations, demandes de devis et messages reçus depuis le site."
        actions={
          <button type="button" className="a-btn a-btn--ghost" onClick={exportCsv}>
            <Icon name="download" size={16} /> Exporter (Excel)
          </button>
        }
      />
      <div className="a-filters">
        <div className="a-chips">
          {[['', 'Toutes'], ['inscription', 'Inscriptions'], ['devis', 'Devis'], ['contact', 'Messages']].map(([v, l]) => (
            <button key={v || 'all'} type="button" className={`a-chip ${type === v ? 'is-on' : ''}`} onClick={() => setFilter('type', v)}>
              {l}
            </button>
          ))}
        </div>
        <select value={status} onChange={(e) => setFilter('status', e.target.value)} className="a-select">
          <option value="">Tous les statuts</option>
          {Object.entries(STATUS).map(([k, s]) => (
            <option key={k} value={k}>
              {s.label}
            </option>
          ))}
        </select>
        <input className="a-search" type="search" placeholder="Nom, téléphone, référence…" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} />
      </div>

      {!data ? (
        <Spinner />
      ) : !data.items.length ? (
        <Empty icon="mail">Aucune demande ne correspond.</Empty>
      ) : (
        <>
          <ul className="a-rows">
            {data.items.map((m) => (
              <li key={m._id} className={`a-row a-row--click ${m.status === 'nouveau' ? 'is-new' : ''}`}>
                <button type="button" className="a-row__main" onClick={() => open(m)}>
                  <strong>
                    {m.name} <small className="a-ref">{m.reference}</small>
                  </strong>
                  <span>
                    {TYPE_LABEL[m.type]}
                    {m.formationTitle ? ` · ${m.formationTitle}` : m.service ? ` · ${m.service}` : ''} · {m.phone}
                  </span>
                </button>
                <div className="a-row__meta">
                  <span className="a-date">{fmtDateTime(m.createdAt)}</span>
                  <Badge tone={STATUS[m.status]?.tone}>{STATUS[m.status]?.label}</Badge>
                </div>
              </li>
            ))}
          </ul>
          <Pagination page={data.page} pages={data.pages} onPage={setPage} />
        </>
      )}

      {current && (
        <MessageDetail
          m={current}
          onClose={() => {
            setCurrent(null);
            if (openId) setFilter('id', '');
          }}
          onUpdate={update}
          onDelete={remove}
        />
      )}
    </>
  );
}

/** Numéro sénégalais à 9 chiffres → indicatif 221 ajouté */
const waNumber = (phone) => {
  const d = String(phone || '').replace(/\D/g, '');
  return d.length === 9 ? `221${d}` : d;
};

function MessageDetail({ m, onClose, onUpdate, onDelete }) {
  const [notes, setNotes] = useState(m.notes || '');
  useEffect(() => setNotes(m.notes || ''), [m.notes]);
  const greet = `Bonjour ${m.name}, ici RASSOUL BTP Services au sujet de votre ${m.type === 'inscription' ? `inscription à la ${m.formationTitle || 'formation'}` : m.type === 'devis' ? 'demande de devis' : 'message'} (${m.reference}).`;
  const rows = [
    ['Référence', m.reference],
    ['Reçue le', fmtDateTime(m.createdAt)],
    ['Téléphone', m.phone],
    ['E-mail', m.email],
    ['Formation', m.formationTitle],
    ['Service', m.service],
    ['Entreprise', m.company],
    ['Ville', m.city],
    ['Niveau', m.level],
    ['Disponibilité', m.schedule],
    ['Règlement', m.paymentPlan],
    ['Objet', m.subject],
    ['Langue', m.locale === 'en' ? 'Anglais' : 'Français'],
  ].filter(([, v]) => v);

  return (
    <Modal
      title={`${TYPE_LABEL[m.type]} — ${m.name}`}
      onClose={onClose}
      wide
      footer={
        <>
          <button type="button" className="a-btn a-btn--ghost a-btn--danger-text" onClick={onDelete}>
            <Icon name="trash" size={16} /> Supprimer
          </button>
          <button type="button" className="a-btn a-btn--primary" onClick={() => onUpdate({ status: 'traite', notes })}>
            <Icon name="check" size={16} /> Marquer comme traité
          </button>
        </>
      }
    >
      <div className="a-detail">
        <dl className="a-dl">
          {rows.map(([k, v]) => (
            <div key={k}>
              <dt>{k}</dt>
              <dd>{v}</dd>
            </div>
          ))}
        </dl>
        {m.message && (
          <div className="a-message">
            <span className="a-label">Message</span>
            <p>{m.message}</p>
          </div>
        )}
        <div className="a-reply">
          {m.phone && (
            <a className="a-btn a-btn--whatsapp a-btn--sm" href={whatsappLink(waNumber(m.phone), greet)} target="_blank" rel="noopener noreferrer">
              <Icon name="whatsapp" size={16} /> WhatsApp
            </a>
          )}
          {m.phone && (
            <a className="a-btn a-btn--ghost a-btn--sm" href={telLink(m.phone)}>
              <Icon name="phone" size={16} /> Appeler
            </a>
          )}
          {m.email && (
            <a className="a-btn a-btn--ghost a-btn--sm" href={`mailto:${m.email}?subject=${encodeURIComponent(`RASSOUL BTP Services — ${m.reference}`)}&body=${encodeURIComponent(`${greet}\n\n`)}`}>
              <Icon name="mail" size={16} /> Répondre par e-mail
            </a>
          )}
        </div>
        <label className="a-control">
          <span className="a-label">Statut</span>
          <select value={m.status} onChange={(e) => onUpdate({ status: e.target.value })}>
            {Object.entries(STATUS).map(([k, s]) => (
              <option key={k} value={k}>
                {s.label}
              </option>
            ))}
          </select>
        </label>
        <label className="a-control">
          <span className="a-label">Notes internes</span>
          <textarea rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={4000} placeholder="Ex. rappelé le 03/12, paiement prévu lundi…" />
          {notes !== (m.notes || '') && (
            <button type="button" className="a-btn a-btn--ghost a-btn--sm" onClick={() => onUpdate({ notes })}>
              Enregistrer la note
            </button>
          )}
        </label>
      </div>
    </Modal>
  );
}
