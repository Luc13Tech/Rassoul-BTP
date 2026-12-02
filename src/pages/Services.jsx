import { useLang } from '../lib/i18n.jsx';
import { useSite } from '../lib/site.jsx';
import { useSeo } from '../lib/seo.js';
import { PageHero, ServiceCard, CtaBand } from '../components/ui.jsx';

export default function Services() {
  const { t, tr, lang } = useLang();
  const { settings = {}, services = [] } = useSite();
  const sec = settings.sections?.services || {};
  const title = tr(sec.title) || t('nav.services');
  useSeo({ title, description: tr(sec.subtitle), path: '/services', lang });

  return (
    <>
      <PageHero kicker={t('services.kicker')} title={title} subtitle={tr(sec.subtitle)} crumbs={[{ label: title }]} />
      <section className="section section--sand">
        <div className="container">
          <div className="services-grid services-grid--full">
            {services.map((s, i) => (
              <ServiceCard key={s._id} service={s} index={i} />
            ))}
          </div>
        </div>
      </section>
      <CtaBand />
    </>
  );
}
