import { useState } from 'react';
import { useLang } from '../lib/i18n.jsx';
import { useSite } from '../lib/site.jsx';
import { useRouter } from '../lib/router.jsx';
import { validate, submitAndMail, serverErrors } from '../lib/forms.js';
import { Field } from './ui.jsx';
import Icon from './Icon.jsx';

/** Formulaire de contact / demande de devis (enregistrement + e-mail prérempli) */
export default function ContactForm() {
  const { t, tr, lang } = useLang();
  const { settings, services = [] } = useSite();
  const { query } = useRouter();
  const preService = services.find((s) => s.slug === query.get('service'));
  const [type, setType] = useState(query.get('type') === 'devis' || preService ? 'devis' : 'contact');
  const [v, setV] = useState({
    name: '', phone: '', email: '', company: '', city: '',
    service: preService ? tr(preService.title) : '', subject: '', message: '', website: '',
  });
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState('idle');
  const [result, setResult] = useState(null);
  const [formError, setFormError] = useState('');
  const set = (k) => (e) => setV((s) => ({ ...s, [k]: e.target.value }));

  const onSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    const errs = validate(
      v,
      { name: { required: true, min: 2 }, phone: { required: true, phone: true }, email: { email: true }, message: { required: true, min: 5 } },
      lang
    );
    setErrors(errs);
    if (Object.keys(errs).length) {
      setFormError(t('form.error'));
      return;
    }
    setStatus('sending');
    const label = (key, val) => (val ? `${t(key)} : ${val}` : null);
    const kind = type === 'devis' ? t('contact.typeQuote') : t('contact.typeContact');
    try {
      const res = await submitAndMail({
        payload: {
          type,
          name: v.name,
          phone: v.phone,
          email: v.email,
          company: v.company,
          city: v.city,
          service: v.service,
          subject: v.subject,
          message: v.message,
          locale: lang,
          website: v.website,
        },
        inbox: settings?.company?.emailInbox,
        subject: `${kind}${v.service ? ` – ${v.service}` : ''} – ${v.name}`,
        lines: [
          lang === 'en' ? 'Hello,' : 'Bonjour,',
          '',
          label('form.service', v.service),
          label('form.subject', v.subject),
          '',
          v.message,
          '',
          label('form.name', v.name),
          label('form.phone', v.phone),
          label('form.email', v.email),
          label('form.company', v.company),
          label('form.city', v.city),
        ],
      });
      setResult(res);
      setStatus('done');
    } catch (err) {
      setErrors(serverErrors(err));
      setFormError(err.message || t('form.error'));
      setStatus('idle');
    }
  };

  if (status === 'done') {
    return (
      <div className="form-success" role="status">
        <span className="form-success__icon">
          <Icon name="check" size={30} />
        </span>
        <h3>{t('form.successTitle')}</h3>
        {result?.reference && (
          <p className="form-success__ref">
            {t('form.reference')} : <strong>{result.reference}</strong>
          </p>
        )}
        <p>{result?.offline ? t('form.offline') : t('form.successText')}</p>
        <a href={result?.href} className="btn btn--ghost btn--sm">
          <Icon name="mail" size={16} /> {t('form.openMail')}
        </a>
      </div>
    );
  }

  return (
    <form className="form" onSubmit={onSubmit} noValidate>
      <div className="segmented segmented--tabs" role="tablist">
        {[
          ['contact', t('contact.typeContact')],
          ['devis', t('contact.typeQuote')],
        ].map(([k, l]) => (
          <button key={k} type="button" role="tab" aria-selected={type === k} className={`segmented__opt ${type === k ? 'is-on' : ''}`} onClick={() => setType(k)}>
            {l}
          </button>
        ))}
      </div>
      <div className="form__grid">
        <Field label={t('form.name')} required error={errors.name}>
          <input value={v.name} onChange={set('name')} autoComplete="name" maxLength={120} />
        </Field>
        <Field label={t('form.phone')} required error={errors.phone}>
          <input value={v.phone} onChange={set('phone')} type="tel" inputMode="tel" autoComplete="tel" placeholder="+221 …" maxLength={30} />
        </Field>
        <Field label={t('form.email')} error={errors.email}>
          <input value={v.email} onChange={set('email')} type="email" autoComplete="email" maxLength={160} />
        </Field>
        {type === 'devis' ? (
          <Field label={t('form.company')}>
            <input value={v.company} onChange={set('company')} autoComplete="organization" maxLength={160} />
          </Field>
        ) : (
          <Field label={t('form.subject')}>
            <input value={v.subject} onChange={set('subject')} maxLength={200} />
          </Field>
        )}
        <Field label={t('form.service')} className={type === 'devis' ? '' : 'field--full'}>
          <select value={v.service} onChange={set('service')}>
            <option value="">—</option>
            {services.map((s) => (
              <option key={s._id} value={tr(s.title)}>
                {tr(s.title)}
              </option>
            ))}
            <option value={t('nav.formations')}>{t('nav.formations')}</option>
            <option value={t('form.serviceOther')}>{t('form.serviceOther')}</option>
          </select>
        </Field>
        {type === 'devis' && (
          <Field label={t('form.city')}>
            <input value={v.city} onChange={set('city')} autoComplete="address-level2" maxLength={120} />
          </Field>
        )}
        <Field label={type === 'devis' ? t('form.projectDetails') : t('form.message')} required error={errors.message} className="field--full">
          <textarea value={v.message} onChange={set('message')} rows={6} maxLength={4000} />
        </Field>
      </div>
      <input className="hp" tabIndex={-1} autoComplete="off" value={v.website} onChange={set('website')} aria-hidden="true" name="website" />
      {formError && <p className="form__error" role="alert">{formError}</p>}
      <button type="submit" className="btn btn--primary btn--block btn--lg" disabled={status === 'sending'}>
        {status === 'sending' ? t('form.sending') : t('form.submit')}
        {status !== 'sending' && <Icon name="arrow-right" size={18} />}
      </button>
    </form>
  );
}
