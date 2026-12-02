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
