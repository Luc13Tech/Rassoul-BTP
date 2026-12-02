import { postPublic } from './api.js';
import { buildMailto, openMail } from './mail.js';

export const INBOX_FALLBACK = 'rassoulbtpservice@gmail.com';

const PHONE_RX = /^[+\d\s().-]{6,30}$/;
const EMAIL_RX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/** Validation côté navigateur (le serveur revalide tout) */
export function validate(values, rules, lang = 'fr') {
  const msg = {
    fr: { required: 'Champ obligatoire.', phone: 'Numéro invalide.', email: 'E-mail invalide.', min: 'Texte trop court.' },
    en: { required: 'Required field.', phone: 'Invalid number.', email: 'Invalid email.', min: 'Text too short.' },
  }[lang];
  const errors = {};
  for (const [field, rule] of Object.entries(rules)) {
    const v = String(values[field] ?? '').trim();
    if (rule.required && !v) errors[field] = msg.required;
    else if (v && rule.phone && !PHONE_RX.test(v)) errors[field] = msg.phone;
    else if (v && rule.email && !EMAIL_RX.test(v)) errors[field] = msg.email;
    else if (v && rule.min && v.length < rule.min) errors[field] = msg.min;
  }
  return errors;
}

/**
 * Enregistre la demande dans l'administration puis ouvre la messagerie
 * de l'utilisateur avec le message prérempli. Si le serveur est injoignable,
 * la messagerie s'ouvre quand même : la demande n'est jamais perdue.
 */
export async function submitAndMail({ payload, inbox, subject, lines }) {
  let reference = '';
  let offline = false;
  if (!payload) {
    offline = true;
  } else {
    try {
      const res = await postPublic('/messages', payload);
      reference = res.reference || '';
    } catch (err) {
      if (err.status && err.status >= 400 && err.status < 500 && err.status !== 429) throw err;
      offline = true;
    }
  }
  const body = reference ? [...lines, '', `Référence : ${reference}`] : lines;
  const href = buildMailto(inbox || INBOX_FALLBACK, reference ? `${subject} [${reference}]` : subject, body);
  openMail(href);
  return { reference, offline, href };
}

/** Transforme les erreurs de validation serveur en { champ: message } */
export function serverErrors(err) {
  const out = {};
  (err?.details || []).forEach((d) => {
    if (d.path && !out[d.path]) out[d.path] = d.message;
  });
  return out;
}
