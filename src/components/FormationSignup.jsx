import { useState } from 'react';
import { useLang } from '../lib/i18n.jsx';
import { useSite } from '../lib/site.jsx';
import { validate, submitAndMail, serverErrors } from '../lib/forms.js';
import { formatNumber } from '../lib/format.js';
import { Field } from './ui.jsx';
import Icon from './Icon.jsx';

const EMPTY = { name: '', phone: '', email: '', city: '', level: '', schedule: '', paymentPlan: '', message: '', website: '', consent: false };

/** Formulaire d'inscription à une formation (enregistrement + e-mail prérempli) */
export default function FormationSignup({ formation }) {
  const { t, tr, lang } = useLang();
  const { settings } = useSite();
  const [v, setV] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState('idle');
  const [result, setResult] = useState(null);
  const [formError, setFormError] = useState('');

  const set = (k) => (e) => setV((s) => ({ ...s, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }));
  const title = tr(formation.title);
  const hasMonthly = formation.monthly > 0;

  const onSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    const errs = validate(v, { name: { required: true, min: 2 }, phone: { required: true, phone: true }, email: { email: true } }, lang);
    if (!v.consent) errs.consent = lang === 'en' ? 'Please tick this box.' : 'Veuillez cocher cette case.';
    setErrors(errs);
    if (Object.keys(errs).length) {
      setFormError(t('form.error'));
      return;
    }
    setStatus('sending');
    const label = (key, val) => (val ? `${t(key)} : ${val}` : null);
    const levelLabel = v.level ? t(`form.level${v.level}`) : '';
    const scheduleLabel = v.schedule ? t(`form.schedule${v.schedule}`) : '';
    const payLabel = v.paymentPlan ? t(`form.payment${v.paymentPlan}`) : '';
    try {
      const res = await submitAndMail({
        // Données de secours (API injoignable) : pas d'enregistrement, e-mail uniquement
        payload: String(formation._id || '').startsWith('fallback') ? null : {
          type: 'inscription',
          formation: formation._id,
          name: v.name,
          phone: v.phone,
          email: v.email,
          city: v.city,
          level: levelLabel,
          schedule: scheduleLabel,
          paymentPlan: payLabel,
          message: v.message,
          locale: lang,
          website: v.website,
        },
        inbox: settings?.company?.emailInbox,
        subject: `${tr(settings?.formationsPage?.emailSubject) || t('formations.formTitle')} – ${title} – ${v.name}`,
        lines: [
          lang === 'en' ? 'Hello,' : 'Bonjour,',
          '',
          lang === 'en' ? `I would like to sign up for: ${title}.` : `Je souhaite m’inscrire à la formation : ${title}.`,
          formation.price ? `${t('formations.price')} : ${tr(formation.priceLabel) || `${formatNumber(formation.price, lang)} F`}` : null,
          '',
          label('form.name', v.name),
          label('form.phone', v.phone),
          label('form.email', v.email),
          label('form.city', v.city),
          label('form.level', levelLabel),
          label('form.schedule', scheduleLabel),
          label('form.payment', payLabel),
          v.message ? `\n${t('form.message')} :\n${v.message}` : null,
          '',
          lang === 'en' ? 'Thank you.' : 'Merci.',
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
      {tr(settings?.formationsPage?.signupIntro) && <p className="form__intro">{tr(settings.formationsPage.signupIntro)}</p>}
      <div className="form__selected">
        <Icon name="graduation" size={20} />
        <div>
          <span className="form__selected-label">{t('form.formation')}</span>
          <strong>{title}</strong>
        </div>
      </div>
      <div className="form__grid">
        <Field label={t('form.name')} required error={errors.name}>
          <input value={v.name} onChange={set('name')} autoComplete="name" maxLength={120} />
        </Field>
        <Field label={t('form.phone')} required error={errors.phone}>
          <input value={v.phone} onChange={set('phone')} type="tel" autoComplete="tel" inputMode="tel" placeholder="+221 …" maxLength={30} />
        </Field>
        <Field label={t('form.email')} error={errors.email}>
          <input value={v.email} onChange={set('email')} type="email" autoComplete="email" maxLength={160} />
        </Field>
        <Field label={t('form.city')}>
          <input value={v.city} onChange={set('city')} autoComplete="address-level2" maxLength={120} />
        </Field>
        <Field label={t('form.level')}>
          <select value={v.level} onChange={set('level')}>
            <option value="">—</option>
            <option value="Beginner">{t('form.levelBeginner')}</option>
            <option value="Intermediate">{t('form.levelIntermediate')}</option>
            <option value="Advanced">{t('form.levelAdvanced')}</option>
          </select>
        </Field>
        <Field label={t('form.schedule')}>
          <select value={v.schedule} onChange={set('schedule')}>
            <option value="">—</option>
            <option value="Week">{t('form.scheduleWeek')}</option>
            <option value="Evening">{t('form.scheduleEvening')}</option>
            <option value="Weekend">{t('form.scheduleWeekend')}</option>
          </select>
        </Field>
        {hasMonthly && (
          <Field label={t('form.payment')} className="field--full">
            <div className="segmented">
              {['Full', 'Monthly'].map((p) => (
                <label key={p} className={`segmented__opt ${v.paymentPlan === p ? 'is-on' : ''}`}>
                  <input type="radio" name="paymentPlan" value={p} checked={v.paymentPlan === p} onChange={set('paymentPlan')} />
                  {t(`form.payment${p}`)}
                </label>
              ))}
            </div>
          </Field>
        )}
        <Field label={t('form.message')} className="field--full">
          <textarea value={v.message} onChange={set('message')} rows={4} maxLength={4000} />
        </Field>
      </div>
      <input className="hp" tabIndex={-1} autoComplete="off" value={v.website} onChange={set('website')} aria-hidden="true" name="website" />
      <label className={`check ${errors.consent ? 'has-error' : ''}`}>
        <input type="checkbox" checked={v.consent} onChange={set('consent')} />
        <span>{t('form.consent')}</span>
      </label>
      {formError && <p className="form__error" role="alert">{formError}</p>}
      <button type="submit" className="btn btn--primary btn--block btn--lg" disabled={status === 'sending'}>
        {status === 'sending' ? t('form.sending') : t('form.submitSignup')}
        {status !== 'sending' && <Icon name="arrow-right" size={18} />}
      </button>
    </form>
  );
}
