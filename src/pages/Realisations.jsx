import { useMemo } from 'react';
import { useRouter } from '../lib/router.jsx';
import { useLang } from '../lib/i18n.jsx';
import { useSite } from '../lib/site.jsx';
import { useSeo } from '../lib/seo.js';
import { PageHero, RealisationCard, CtaBand } from '../components/ui.jsx';

export default function Realisations() {
  const { t, tr, lang } = useLang();
  const { query, navigate } = useRouter();
  const { settings = {}, realisations = [], categories = [] } = useSite();
  const sec = settings.sections?.realisations || {};
  const title = tr(sec.title) || t('nav.realisations');
  const cat = query.get('categorie') || 'all';
  useSeo({ title, description: tr(sec.subtitle), path: '/realisations', lang });

  const usedCats = useMemo(() => categories.filter((c) => realisations.some((r) => r.category?.slug === c.slug)), [categories, realisations]);
  const shown = cat === 'all' ? realisations : realisations.filter((r) => r.category?.slug === cat);
  const pick = (slug) => navigate(slug === 'all' ? '/realisations' : `/realisations?categorie=${slug}`, { replace: true, scroll: false });

  return (
    <>
      <PageHero kicker={t('realisations.kicker')} title={title} subtitle={tr(sec.subtitle)} crumbs={[{ label: title }]} />
      <section className="section">
        <div className="container">
          <div className="filters" role="tablist">
            <button type="button" role="tab" aria-selected={cat === 'all'} className={`filter ${cat === 'all' ? 'is-active' : ''}`} onClick={() => pick('all')}>
              {t('realisations.all')} <span className="filter__count">{realisations.length}</span>
            </button>
            {usedCats.map((c) => (
              <button key={c._id} type="button" role="tab" aria-selected={cat === c.slug} className={`filter ${cat === c.slug ? 'is-active' : ''}`} onClick={() => pick(c.slug)}>
                {tr(c.name)} <span className="filter__count">{realisations.filter((r) => r.category?.slug === c.slug).length}</span>
              </button>
            ))}
          </div>
          {shown.length ? (
            <div className="real-grid">
              {shown.map((r, i) => (
                <RealisationCard key={r._id} item={r} index={i} />
              ))}
            </div>
          ) : (
            <p className="empty">{t('realisations.empty')}</p>
          )}
        </div>
      </section>
      <CtaBand />
    </>
  );
}
