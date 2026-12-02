import { useLang } from '../lib/i18n.jsx';
import { useSite } from '../lib/site.jsx';
import { useSeo } from '../lib/seo.js';
import { PageHero, PartnerTile, CtaBand } from '../components/ui.jsx';

export default function Partners() {
  const { t, tr, lang } = useLang();
  const { settings = {}, partners = [] } = useSite();
  const sec = settings.sections?.partners || {};
  const title = tr(sec.title) || t('nav.partners');
  useSeo({ title, description: tr(sec.subtitle), path: '/partenaires', lang });

  return (
    <>
      <PageHero kicker={t('partners.kicker')} title={title} subtitle={tr(sec.subtitle)} crumbs={[{ label: title }]} />
      <section className="section section--sand">
        <div className="container">
          <div className="partners-grid">
            {partners.map((p, i) => (
              <div key={p._id} className="partners-grid__cell reveal" style={{ '--d': `${(i % 5) * 60}ms` }}>
                <PartnerTile partner={p} />
                {tr(p.description) && <p className="partners-grid__desc">{tr(p.description)}</p>}
              </div>
            ))}
          </div>
        </div>
      </section>
      <CtaBand />
    </>
  );
}
