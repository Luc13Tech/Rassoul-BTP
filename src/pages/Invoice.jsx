import { useMemo, useRef, useState } from 'react';
import { useLang } from '../lib/i18n.jsx';
import { useSite } from '../lib/site.jsx';
import { useSeo } from '../lib/seo.js';
import { postPublic } from '../lib/api.js';
import { formatMoney, formatNumber, formatDate } from '../lib/format.js';
import Icon from '../components/Icon.jsx';
import { PageHero, Field } from '../components/ui.jsx';

let uid = 0;
const newLine = () => ({ id: ++uid, description: '', quantity: '1', unitPrice: '' });
const num = (v) => {
  const n = parseFloat(String(v).replace(/\s/g, '').replace(',', '.'));
  return Number.isFinite(n) ? n : 0;
};

export default function Invoice() {
  const { t, tr, lang } = useLang();
  const { settings = {} } = useSite();
  const cfg = settings.invoice || {};
  const sec = settings.sections?.invoice || {};
  const title = t('nav.invoice');
  useSeo({ title: tr(sec.title) || title, description: tr(sec.subtitle), path: '/facture', lang });

  const [client, setClient] = useState({ name: '', address: '', contact: '', ninea: '' });
  const [details, setDetails] = useState({ object: '', emissionDate: '', dueDate: '', applyTva: true });
  const [lines, setLines] = useState(() => [newLine()]);
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState('idle');
  const [message, setMessage] = useState('');
  const [invoice, setInvoice] = useState(null);
  const [pdfBusy, setPdfBusy] = useState(false);
  const docRef = useRef(null);

  const rate = details.applyTva ? (typeof cfg.tvaRate === 'number' ? cfg.tvaRate : 18) : 0;
  const totals = useMemo(() => {
    const subtotal = lines.reduce((s, l) => s + Math.round(num(l.quantity) * num(l.unitPrice)), 0);
    const tva = Math.round((subtotal * rate) / 100);
    return { subtotal, tva, total: subtotal + tva };
  }, [lines, rate]);

  const setC = (k) => (e) => setClient((s) => ({ ...s, [k]: e.target.value }));
  const setD = (k) => (e) => setDetails((s) => ({ ...s, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }));
  const setL = (id, k) => (e) => setLines((ls) => ls.map((l) => (l.id === id ? { ...l, [k]: e.target.value } : l)));
  const removeLine = (id) => setLines((ls) => (ls.length > 1 ? ls.filter((l) => l.id !== id) : ls));

  const onSubmit = async (e) => {
    e.preventDefault();
    setMessage('');
    const errs = {};
    if (client.name.trim().length < 2) errs.name = lang === 'en' ? 'Client name is required.' : 'Le nom du client est obligatoire.';
    lines.forEach((l) => {
      if (!l.description.trim()) errs[`d${l.id}`] = true;
      if (num(l.quantity) <= 0) errs[`q${l.id}`] = true;
      if (l.unitPrice === '' || num(l.unitPrice) < 0) errs[`p${l.id}`] = true;
    });
    if (details.dueDate && details.emissionDate && details.dueDate < details.emissionDate) {
      errs.dueDate = lang === 'en' ? 'The due date is before the issue date.' : 'L’échéance précède la date d’émission.';
    }
    setErrors(errs);
    if (Object.keys(errs).length) {
      setMessage(t('form.error'));
      return;
    }
    setStatus('sending');
    try {
      const res = await postPublic('/invoices', {
        client: { name: client.name.trim(), address: client.address.trim(), contact: client.contact.trim(), ninea: client.ninea.trim() },
        object: details.object.trim(),
        emissionDate: details.emissionDate,
        dueDate: details.dueDate,
        applyTva: details.applyTva,
        locale: lang,
        lines: lines.map((l) => ({ description: l.description.trim(), quantity: num(l.quantity), unitPrice: num(l.unitPrice) })),
      });
      setInvoice(res.item);
      setStatus('done');
      requestAnimationFrame(() => docRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
    } catch (err) {
      setStatus('idle');
      setMessage(err.status ? err.message : t('invoice.offline'));
    }
  };

  const labels = {
    title: lang === 'en' ? 'Invoice' : 'Facture',
    number: t('invoice.number'),
    emission: t('invoice.emission'),
    due: t('invoice.due'),
    billedTo: t('invoice.billedTo'),
    object: lang === 'en' ? 'Subject' : 'Objet',
    description: t('invoice.description'),
    quantity: lang === 'en' ? 'Qty' : 'Qté',
    unitPrice: lang === 'en' ? 'Unit price' : 'P.U. HT',
    total: t('invoice.total'),
    subtotal: t('invoice.subtotal'),
    tva: t('invoice.tva'),
    totalTtc: t('invoice.totalTtc'),
    inWords: t('invoice.inWords'),
    terms: t('invoice.terms'),
    paymentMethods: t('invoice.paymentMethods'),
    bank: t('invoice.bank'),
    mobileMoney: t('invoice.mobileMoney'),
    phone: t('contact.phone'),
    email: t('common.email'),
    page: 'Page',
  };

  const downloadPdf = async () => {
    if (!invoice) return;
    setPdfBusy(true);
    try {
      const { buildInvoicePdf, downloadBytes } = await import('../lib/invoicePdf.js');
      const bytes = await buildInvoicePdf(invoice, labels, invoice.locale || lang);
      downloadBytes(bytes, `${invoice.number}.pdf`);
    } catch (err) {
      console.error(err);
      setMessage(lang === 'en' ? 'The PDF could not be created. Use “Print” instead.' : 'Le PDF n’a pas pu être créé. Utilisez « Imprimer ».');
    } finally {
      setPdfBusy(false);
    }
  };

  const reset = () => {
    setClient({ name: '', address: '', contact: '', ninea: '' });
    setDetails({ object: '', emissionDate: '', dueDate: '', applyTva: true });
    setLines([newLine()]);
    setInvoice(null);
    setStatus('idle');
    setMessage('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <>
      <PageHero kicker={t('invoice.kicker')} title={tr(sec.title) || title} subtitle={tr(sec.subtitle)} crumbs={[{ label: title }]} />

      <section className="section invoice-page">
        <div className="container">
          {!invoice && (
            <form className="invoice-form" onSubmit={onSubmit} noValidate>
              <div className="invoice-form__cols">
                <fieldset className="panel reveal">
                  <legend className="panel__title">
                    <Icon name="users" size={20} /> {t('invoice.client')}
                  </legend>
                  <Field label={t('invoice.clientName')} required error={errors.name}>
                    <input value={client.name} onChange={setC('name')} maxLength={160} autoComplete="organization" />
                  </Field>
                  <Field label={t('invoice.clientAddress')}>
                    <textarea value={client.address} onChange={setC('address')} rows={2} maxLength={400} />
                  </Field>
                  <div className="form__grid">
                    <Field label={t('invoice.clientContact')}>
                      <input value={client.contact} onChange={setC('contact')} maxLength={160} />
                    </Field>
                    <Field label={t('invoice.clientNinea')}>
                      <input value={client.ninea} onChange={setC('ninea')} maxLength={60} />
                    </Field>
                  </div>
                </fieldset>

                <fieldset className="panel reveal">
                  <legend className="panel__title">
                    <Icon name="calendar" size={20} /> {t('invoice.details')}
                  </legend>
                  <Field label={t('invoice.object')}>
                    <input value={details.object} onChange={setD('object')} maxLength={300} />
                  </Field>
                  <div className="form__grid">
                    <Field label={t('invoice.emission')} hint={t('invoice.emissionHint')}>
                      <input type="date" value={details.emissionDate} onChange={setD('emissionDate')} />
                    </Field>
                    <Field label={t('invoice.due')} hint={t('invoice.dueHint')} error={errors.dueDate}>
                      <input type="date" value={details.dueDate} onChange={setD('dueDate')} min={details.emissionDate || undefined} />
                    </Field>
                  </div>
                  <label className="switch">
                    <input type="checkbox" checked={details.applyTva} onChange={setD('applyTva')} />
                    <span className="switch__track" aria-hidden="true" />
                    <span>
                      {t('invoice.applyTva')} ({typeof cfg.tvaRate === 'number' ? cfg.tvaRate : 18} %)
                    </span>
                  </label>
                </fieldset>
              </div>

              <fieldset className="panel reveal">
                <legend className="panel__title">
                  <Icon name="file-text" size={20} /> {t('invoice.lines')}
                </legend>
                <div className="lines">
                  <div className="lines__head" aria-hidden="true">
                    <span>{t('invoice.description')}</span>
                    <span>{t('invoice.quantity')}</span>
                    <span>{t('invoice.unitPrice')}</span>
                    <span>{t('invoice.total')}</span>
                    <span />
                  </div>
                  {lines.map((l, i) => (
                    <div className="lines__row" key={l.id}>
                      <label className={`lines__cell lines__cell--desc ${errors[`d${l.id}`] ? 'has-error' : ''}`}>
                        <span className="lines__label">
                          {i + 1}. {t('invoice.description')}
                        </span>
                        <input value={l.description} onChange={setL(l.id, 'description')} maxLength={400} />
                      </label>
                      <label className={`lines__cell ${errors[`q${l.id}`] ? 'has-error' : ''}`}>
                        <span className="lines__label">{t('invoice.quantity')}</span>
                        <input value={l.quantity} onChange={setL(l.id, 'quantity')} inputMode="decimal" />
                      </label>
                      <label className={`lines__cell ${errors[`p${l.id}`] ? 'has-error' : ''}`}>
                        <span className="lines__label">{t('invoice.unitPrice')}</span>
                        <input value={l.unitPrice} onChange={setL(l.id, 'unitPrice')} inputMode="decimal" placeholder="0" />
                      </label>
                      <div className="lines__cell lines__total">
                        <span className="lines__label">{t('invoice.total')}</span>
                        <strong>{formatNumber(Math.round(num(l.quantity) * num(l.unitPrice)), lang)}</strong>
                      </div>
                      <button type="button" className="icon-btn" onClick={() => removeLine(l.id)} disabled={lines.length === 1} aria-label={t('invoice.remove')}>
                        <Icon name="trash" size={18} />
                      </button>
                    </div>
                  ))}
                </div>
                <button type="button" className="btn btn--ghost btn--sm" onClick={() => setLines((ls) => [...ls, newLine()])} disabled={lines.length >= 100}>
                  <Icon name="plus" size={16} /> {t('invoice.addLine')}
                </button>

                <div className="totals">
                  <span className="totals__hint">{t('invoice.estimate')}</span>
                  <div className="totals__row">
                    <span>{t('invoice.subtotal')}</span>
                    <strong>{formatMoney(totals.subtotal, lang, cfg.currency || 'FCFA')}</strong>
                  </div>
                  <div className="totals__row">
                    <span>
                      {t('invoice.tva')} ({rate} %)
                    </span>
                    <strong>{formatMoney(totals.tva, lang, cfg.currency || 'FCFA')}</strong>
                  </div>
                  <div className="totals__row totals__row--grand">
                    <span>{t('invoice.totalTtc')}</span>
                    <strong>{formatMoney(totals.total, lang, cfg.currency || 'FCFA')}</strong>
                  </div>
                </div>
              </fieldset>

              {message && (
                <p className="form__error" role="alert">
                  {message}
                </p>
              )}
              <div className="invoice-form__submit">
                <button type="submit" className="btn btn--primary btn--lg" disabled={status === 'sending'}>
                  <Icon name="file-text" size={18} /> {status === 'sending' ? t('invoice.generating') : t('invoice.generate')}
                </button>
              </div>
            </form>
          )}

          {invoice && (
            <div className="invoice-result" ref={docRef}>
              <div className="invoice-actions no-print">
                <button type="button" className="btn btn--primary" onClick={downloadPdf} disabled={pdfBusy}>
                  <Icon name="download" size={18} /> {pdfBusy ? t('invoice.preparingPdf') : t('invoice.download')}
                </button>
                <button type="button" className="btn btn--ghost" onClick={() => window.print()}>
                  <Icon name="printer" size={18} /> {t('invoice.print')}
                </button>
                <button type="button" className="btn btn--ghost" onClick={reset}>
                  <Icon name="plus" size={18} /> {t('invoice.new')}
                </button>
              </div>
              {message && <p className="form__error no-print">{message}</p>}
              <InvoiceDoc inv={invoice} labels={labels} lang={invoice.locale || lang} />
            </div>
          )}
        </div>
      </section>
    </>
  );
}

/** Aperçu HTML fidèle au PDF (sert aussi à l'impression) */
function InvoiceDoc({ inv, labels, lang }) {
  const c = inv.company || {};
  const cur = inv.currency || 'FCFA';
  return (
    <article className="invoice-doc" style={{ '--accent': c.accentColor || '#E8701A' }}>
      <header className="invoice-doc__head">
        <div className="invoice-doc__company">
          {c.logoUrl ? <img src={c.logoUrl} alt={c.name} className="invoice-doc__logo" /> : <strong className="invoice-doc__name">{c.name}</strong>}
          <strong>{c.name}</strong>
          {c.slogan && <em className="invoice-doc__slogan">{c.slogan}</em>}
          {c.rc && <span>RC : {c.rc}</span>}
          {c.ninea && <span>NINEA : {c.ninea}</span>}
          {c.address && <span>{c.address}</span>}
          {c.phone && (
            <span>
              {labels.phone} : {c.phone}
            </span>
          )}
          {c.email && (
            <span>
              {labels.email} : {c.email}
            </span>
          )}
        </div>
        <div className="invoice-doc__meta">
          <h2>{labels.title}</h2>
          <dl>
            <dt>{labels.number}</dt>
            <dd>{inv.number}</dd>
            <dt>{labels.emission}</dt>
            <dd>{formatDate(inv.emissionDate, lang)}</dd>
            {inv.dueDate && (
              <>
                <dt>{labels.due}</dt>
                <dd>{formatDate(inv.dueDate, lang)}</dd>
              </>
            )}
          </dl>
          <div className="invoice-doc__client">
            <span className="invoice-doc__client-label">{labels.billedTo}</span>
            <strong>{inv.client?.name}</strong>
            {inv.client?.address && <span className="pre-line">{inv.client.address}</span>}
            {inv.client?.contact && <span>{inv.client.contact}</span>}
            {inv.client?.ninea && <span>NINEA : {inv.client.ninea}</span>}
          </div>
        </div>
      </header>

      {inv.object && (
        <p className="invoice-doc__object">
          <strong>{labels.object} :</strong> {inv.object}
        </p>
      )}

      <div className="invoice-doc__table-wrap">
        <table className="invoice-doc__table">
          <thead>
            <tr>
              <th>{labels.description}</th>
              <th>{labels.quantity}</th>
              <th>{labels.unitPrice}</th>
              <th>{labels.total}</th>
            </tr>
          </thead>
          <tbody>
            {inv.lines.map((l, i) => (
              <tr key={i}>
                <td>{l.description}</td>
                <td>{formatNumber(l.quantity, lang, 2)}</td>
                <td>{formatNumber(l.unitPrice, lang, 2)}</td>
                <td>{formatNumber(l.total, lang)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="invoice-doc__totals">
        <div>
          <span>{labels.subtotal}</span>
          <strong>{formatMoney(inv.subtotal, lang, cur)}</strong>
        </div>
        <div>
          <span>
            {labels.tva} ({inv.tvaRate} %)
          </span>
          <strong>{formatMoney(inv.tva, lang, cur)}</strong>
        </div>
        <div className="invoice-doc__grand">
          <span>{labels.totalTtc}</span>
          <strong>{formatMoney(inv.total, lang, cur)}</strong>
        </div>
      </div>

      <p className="invoice-doc__words">
        {labels.inWords} : <em>{inv.totalInWords}</em>.
      </p>

      <footer className="invoice-doc__foot">
        {c.paymentTerms && (
          <p>
            <strong>{labels.terms} :</strong> {c.paymentTerms}
          </p>
        )}
        {(c.bankDetails || c.mobileMoney) && (
          <p>
            <strong>{labels.paymentMethods} :</strong>
            {c.bankDetails && (
              <span className="invoice-doc__method">
                • {labels.bank} : {c.bankDetails}
              </span>
            )}
            {c.mobileMoney && (
              <span className="invoice-doc__method">
                • {labels.mobileMoney} : {c.mobileMoney}
              </span>
            )}
          </p>
        )}
        {c.thanks && <p className="invoice-doc__thanks">{c.thanks}</p>}
        {c.legalMentions && <p className="invoice-doc__legal">{c.legalMentions}</p>}
      </footer>
    </article>
  );
}
