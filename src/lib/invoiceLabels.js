/** Libellés de la facture (aperçu, PDF) dans la langue de la facture */
export function invoiceLabels(t, lang = 'fr') {
  return {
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
}

/** Moyens de paiement d'une facture (liste récente ou anciens champs) */
export function invoiceMethods(company = {}, labels = {}) {
  if (Array.isArray(company.paymentMethods) && company.paymentMethods.length) {
    return company.paymentMethods.filter((m) => m && m.label).map((m) => ({ label: m.label, details: m.details || '' }));
  }
  const out = [];
  if (company.bankDetails) out.push({ label: labels.bank || 'Virement bancaire', details: company.bankDetails });
  if (company.mobileMoney) out.push({ label: labels.mobileMoney || 'Mobile Money', details: company.mobileMoney });
  return out;
}
