/** 45000 → « 45 000 » (espaces fines insécables) */
export function formatNumber(n, lang = 'fr', digits = 0) {
  const v = Number(n) || 0;
  return new Intl.NumberFormat(lang === 'en' ? 'en-US' : 'fr-FR', { maximumFractionDigits: digits }).format(v);
}

export const formatMoney = (n, lang = 'fr', currency = 'FCFA') => `${formatNumber(n, lang)} ${currency}`;

export function formatDate(value, lang = 'fr') {
  if (!value) return '';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '';
  return new Intl.DateTimeFormat(lang === 'en' ? 'en-GB' : 'fr-FR', { day: '2-digit', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(d);
}

export const todayISO = () => new Date().toISOString().slice(0, 10);

/** Numéro WhatsApp → lien wa.me avec message prérempli */
export function whatsappLink(number, text = '') {
  const n = String(number || '').replace(/\D/g, '');
  if (!n) return '';
  return `https://wa.me/${n}${text ? `?text=${encodeURIComponent(text)}` : ''}`;
}

export const telLink = (phone) => `tel:${String(phone || '').replace(/[^\d+]/g, '')}`;
