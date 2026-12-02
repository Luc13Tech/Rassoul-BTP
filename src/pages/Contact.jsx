import { useLang } from '../lib/i18n.jsx';
import { useSite } from '../lib/site.jsx';
import { useSeo } from '../lib/seo.js';
import { telLink, whatsappLink } from '../lib/format.js';
import Icon from '../components/Icon.jsx';
import { PageHero } from '../components/ui.jsx';
import ContactForm from '../components/ContactForm.jsx';

export default function Contact() {
  const { t, tr, lang } = useLang();
  const { settings = {} } = useSite();
  const company = settings.company || {};
  const sec = settings.sections?.contact || {};
  const title = tr(sec.title) || t('nav.contact');
  useSeo({ title, description: tr(sec.subtitle), path: '/contact', lang });

  const items = [
    tr(company.address) && { icon: 'map-pin', label: t('contact.address'), value: tr(company.address), href: company.mapLink },
    company.phone && { icon: 'phone', label: t('contact.phone'), value: company.phone, href: telLink(company.phone) },
    company.phone2 && { icon: 'phone', label: t('contact.phone'), value: company.phone2, href: telLink(company.phone2) },
    company.emailPublic && { icon: 'mail', label: t('common.email'), value: company.emailPublic, href: `mailto:${company.emailPublic}` },
    tr(company.hours) && { icon: 'clock', label: t('contact.hours'), value: tr(company.hours) },
  ].filter(Boolean);

  return (
    <>
      <PageHero kicker={t('contact.kicker')} title={title} subtitle={tr(sec.subtitle)} crumbs={[{ label: title }]} />
      <section className="section">
        <div className="container contact-layout">
          <aside className="contact-info reveal">
            <h2 className="contact-info__title">{t('contact.info')}</h2>
            <ul>
              {items.map((it, i) => (
                <li key={i}>
                  <span className="contact-info__icon">
                    <Icon name={it.icon} size={20} />
                  </span>
                  <div>
                    <span className="contact-info__label">{it.label}</span>
                    {it.href ? (
                      <a href={it.href} className="pre-line" target={it.href.startsWith('http') ? '_blank' : undefined} rel="noopener noreferrer">
                        {it.value}
                      </a>
                    ) : (
                      <span className="pre-line">{it.value}</span>
                    )}
                  </div>
                </li>
              ))}
            </ul>
            {company.whatsapp && (
              <a href={whatsappLink(company.whatsapp)} target="_blank" rel="noopener noreferrer" className="btn btn--whatsapp btn--block">
                <Icon name="whatsapp" size={18} /> {t('common.whatsapp')}
              </a>
            )}
          </aside>
          <div className="contact-form-card reveal">
            <ContactForm />
          </div>
        </div>
        {company.mapEmbedUrl && (
          <div className="container">
            <iframe className="map" title="Carte" src={company.mapEmbedUrl} loading="lazy" referrerPolicy="no-referrer-when-downgrade" />
          </div>
        )}
      </section>
    </>
  );
}
