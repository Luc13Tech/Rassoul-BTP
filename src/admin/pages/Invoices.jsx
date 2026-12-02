import { useCallback, useEffect, useState } from 'react';
import Icon from '../../components/Icon.jsx';
import { useRouter } from '../../lib/router.jsx';
import { translate } from '../../lib/i18n.jsx';
import { invoiceLabels } from '../../lib/invoiceLabels.js';
import { get, patch, errorText } from '../api.js';
import { ADMIN_BASE } from '../config.js';
import { PageHead, Spinner, Badge, Empty, Modal, Pagination, useToast, fmtDateTime, fmtMoney } from '../kit.jsx';

const fmtDate = (d) => (d ? new Intl.DateTimeFormat('fr-FR', { timeZone: 'UTC' }).format(new Date(d)) : '');

export default function Invoices() {
  const toast = useToast();
  const { query, navigate } = useRouter();
  const openId = query.get('id');
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);
  const [current, setCurrent] = useState(null);

  const load = useCallback(() => {
    const p = new URLSearchParams({ page: String(page) });
    if (q) p.set('q', q);
    if (status) p.set('status', status);
    get(`/admin/invoices?${p}`)
      .then(setData)
      .catch((err) => toast(errorText(err), 'error'));
  }, [page, q, status, toast]);

  useEffect(() => {
    const t = setTimeout(load, q ? 300 : 0);
    return () => clearTimeout(t);
  }, [load, q]);

  const open = useCallback(
    (id) =>
      get(`/admin/invoices/${id}`)
        .then((d) => setCurrent(d.item))
        .catch((err) => toast(errorText(err), 'error')),
    [toast]
  );

  useEffect(() => {
    if (openId) open(openId);
  }, [openId, open]);

  const close = () => {
    setCurrent(null);
    if (openId) navigate(`${ADMIN_BASE}/factures`, { replace: true, scroll: false });
  };

  return (
    <>
      <PageHead
        title="Factures"
        subtitle="Toutes les factures émises depuis la page Facture du site. Une facture n’est jamais supprimée : elle peut être annulée avec un motif."
        actions={
          <a className="a-btn a-btn--primary" href="/facture" target="_blank" rel="noopener noreferrer">
            <Icon name="plus" size={18} /> Nouvelle facture
          </a>
        }
      />
      <div className="a-filters">
        <select className="a-select" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}>
          <option value="">Toutes</option>
          <option value="emise">Émises</option>
          <option value="annulee">Annulées</option>
        </select>
        <input className="a-search" type="search" placeholder="Numéro, client, NINEA…" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} />
      </div>
      {data && (
        <div className="a-sum">
          <span>{data.total} facture{data.total > 1 ? 's' : ''}</span>
          <strong>Total émis (hors annulées) : {fmtMoney(data.sum)}</strong>
        </div>
      )}
      {!data ? (
        <Spinner />
      ) : !data.items.length ? (
        <Empty icon="file-text">Aucune facture.</Empty>
      ) : (
        <>
          <div className="a-table-wrap">
            <table className="a-table">
              <thead>
                <tr>
                  <th>N°</th>
                  <th>Client</th>
                  <th>Émise le</th>
                  <th className="num">Total TTC</th>
                  <th>Statut</th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((f) => (
                  <tr key={f._id} onClick={() => open(f._id)} className="a-table__click">
                    <td>
                      <strong>{f.number}</strong>
                    </td>
                    <td>{f.client?.name}</td>
                    <td>{fmtDate(f.emissionDate)}</td>
                    <td className={`num ${f.status === 'annulee' ? 'a-strike' : ''}`}>{fmtMoney(f.total)}</td>
                    <td>{f.status === 'annulee' ? <Badge tone="danger">Annulée</Badge> : <Badge tone="success">Émise</Badge>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination page={data.page} pages={data.pages} onPage={setPage} />
        </>
      )}
      {current && (
        <InvoiceDetail
          inv={current}
          onClose={close}
          onCancelled={(item) => {
            setCurrent(item);
            load();
          }}
        />
      )}
    </>
  );
}

function InvoiceDetail({ inv, onClose, onCancelled }) {
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [reason, setReason] = useState('');

  const download = async () => {
    setBusy(true);
    try {
      const lang = inv.locale || 'fr';
      const { buildInvoicePdf, downloadBytes } = await import('../../lib/invoicePdf.js');
      const bytes = await buildInvoicePdf(inv, invoiceLabels(translate(lang), lang), lang);
      downloadBytes(bytes, `${inv.number}${inv.status === 'annulee' ? '-ANNULEE' : ''}.pdf`);
    } catch (err) {
      toast(`PDF impossible : ${err.message}`, 'error');
    } finally {
      setBusy(false);
    }
  };

  const cancel = async () => {
    try {
      const d = await patch(`/admin/invoices/${inv._id}/cancel`, { reason });
      toast('Facture annulée');
      setCancelling(false);
      onCancelled(d.item);
    } catch (err) {
      toast(errorText(err), 'error');
    }
  };

  return (
    <Modal
      title={`Facture ${inv.number}`}
      onClose={onClose}
      wide
      footer={
        <>
          {inv.status !== 'annulee' && !cancelling && (
            <button type="button" className="a-btn a-btn--ghost a-btn--danger-text" onClick={() => setCancelling(true)}>
              Annuler la facture
            </button>
          )}
          <button type="button" className="a-btn a-btn--primary" onClick={download} disabled={busy}>
            <Icon name="download" size={16} /> {busy ? 'Préparation…' : 'Télécharger le PDF'}
          </button>
        </>
      }
    >
      {inv.status === 'annulee' && (
        <div className="a-alert a-alert--danger">
          <strong>Facture annulée.</strong> Motif : {inv.cancelReason}
        </div>
      )}
      <dl className="a-dl">
        <div>
          <dt>Client</dt>
          <dd>{inv.client?.name}</dd>
        </div>
        {inv.client?.contact && (
          <div>
            <dt>Contact</dt>
            <dd>{inv.client.contact}</dd>
          </div>
        )}
        {inv.client?.address && (
          <div>
            <dt>Adresse</dt>
            <dd className="pre-line">{inv.client.address}</dd>
          </div>
        )}
        {inv.client?.ninea && (
          <div>
            <dt>NINEA</dt>
            <dd>{inv.client.ninea}</dd>
          </div>
        )}
        {inv.object && (
          <div>
            <dt>Objet</dt>
            <dd>{inv.object}</dd>
          </div>
        )}
        <div>
          <dt>Émise le</dt>
          <dd>{fmtDate(inv.emissionDate)}</dd>
        </div>
        <div>
          <dt>Échéance</dt>
          <dd>{fmtDate(inv.dueDate)}</dd>
        </div>
        <div>
          <dt>Créée</dt>
          <dd>{fmtDateTime(inv.createdAt)}</dd>
        </div>
      </dl>
      <div className="a-table-wrap">
        <table className="a-table a-table--compact">
          <thead>
            <tr>
              <th>Description</th>
              <th className="num">Qté</th>
              <th className="num">P.U. HT</th>
              <th className="num">Total HT</th>
            </tr>
          </thead>
          <tbody>
            {inv.lines.map((l, i) => (
              <tr key={i}>
                <td>{l.description}</td>
                <td className="num">{new Intl.NumberFormat('fr-FR').format(l.quantity)}</td>
                <td className="num">{new Intl.NumberFormat('fr-FR').format(l.unitPrice)}</td>
                <td className="num">{new Intl.NumberFormat('fr-FR').format(l.total)}</td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <td colSpan={3}>Total HT</td>
              <td className="num">{fmtMoney(inv.subtotal)}</td>
            </tr>
            <tr>
              <td colSpan={3}>TVA ({inv.tvaRate} %)</td>
              <td className="num">{fmtMoney(inv.tva)}</td>
            </tr>
            <tr className="a-table__grand">
              <td colSpan={3}>Total TTC</td>
              <td className="num">{fmtMoney(inv.total)}</td>
            </tr>
          </tfoot>
        </table>
      </div>
      <p className="a-words">
        Arrêtée à la somme de : <em>{inv.totalInWords}</em>
      </p>
      {cancelling && (
        <div className="a-alert a-alert--warn">
          <label className="a-control">
            <span className="a-label">Motif de l’annulation (obligatoire)</span>
            <textarea rows={2} value={reason} onChange={(e) => setReason(e.target.value)} maxLength={400} placeholder="Ex. erreur sur le montant, remplacée par FACT-2026-0012" />
          </label>
          <div className="a-row-btns">
            <button type="button" className="a-btn a-btn--ghost a-btn--sm" onClick={() => setCancelling(false)}>
              Retour
            </button>
            <button type="button" className="a-btn a-btn--danger a-btn--sm" disabled={reason.trim().length < 3} onClick={cancel}>
              Confirmer l’annulation
            </button>
          </div>
        </div>
      )}
    </Modal>
  );
}
