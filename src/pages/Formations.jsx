import { useLang } from '../lib/i18n.jsx';
import { useSite } from '../lib/site.jsx';
import { useSeo } from '../lib/seo.js';
import { PageHero, FormationCard, CtaBand } from '../components/ui.jsx';

export default function Formations() {
  const { t, tr, lang } = useLang();
  const { settings = {}, formations = [] } = useSite();
  const sec = settings.sections?.formations || {};
  const title = tr(sec.title) || t('nav.formations');
  useSeo({ title, description: tr(sec.subtitle), path: '/formations', lang });
  const sorted = [...formations].sort((a, b) => Number(b.isPack) - Number(a.isPack));

  return (
    <>
      <PageHero kicker={t('formations.kicker')} title={title} subtitle={tr(sec.subtitle)} crumbs={[{ label: title }]} />
      <section className="section section--dark formations-home">
        <div className="formations-home__glow" aria-hidden="true" />
        <div className="container">
          <div className="formations-grid formations-grid--full">
            {sorted.map((f, i) => (
              <FormationCard key={f._id} formation={f} index={i} />
            ))}
          </div>
        </div>
      </section>
      <CtaBand />
    </>
  );
}
