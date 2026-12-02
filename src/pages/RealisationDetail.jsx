import { useLang } from '../lib/i18n.jsx';
import { useDetail } from '../lib/site.jsx';
import { useSeo } from '../lib/seo.js';
import { Link } from '../lib/router.jsx';
import Icon from '../components/Icon.jsx';
import { PageHero, Img, Gallery, CtaBand } from '../components/ui.jsx';
import NotFound from './NotFound.jsx';

export default function RealisationDetail({ params }) {
  const { t, tr, lang } = useLang();
  const { item, loading } = useDetail('realisations', params.slug);
  const title = tr(item?.title);
  useSeo({ title: title || t('nav.realisations'), description: tr(item?.description).slice(0, 160), image: item?.cover?.url, path: `/realisations/${params.slug}`, lang });

  if (!item && !loading) return <NotFound />;
  if (!item) return <div className="page-loader"><span className="page-loader__bar" /></div>;

  const facts = [
    ['realisations.client', item.client],
    ['realisations.location', item.location],
    ['realisations.year', item.year],
  ].filter(([, v]) => v);

  return (
    <>
      <PageHero
        kicker={tr(item.category?.name) || t('realisations.kicker')}
        title={title}
        crumbs={[{ label: t('nav.realisations'), to: '/realisations' }, { label: title }]}
        image={item.cover?.url}
      />
      <section className="section">
        <div className="container real-detail">
          {item.cover?.url && (
            <div className="real-detail__cover reveal">
              <Img src={item.cover.url} alt={tr(item.cover.alt) || title} width={1600} />
            </div>
          )}
          <div className="real-detail__body">
            <div className="prose reveal">
              {tr(item.description).split(/\n{2,}/).map((p, i) => (
                <p key={i}>{p}</p>
              ))}
            </div>
            {facts.length > 0 && (
              <dl className="facts facts--compact reveal">
                {facts.map(([k, v]) => (
                  <div key={k} className="facts__item">
                    <dt>{t(k)}</dt>
                    <dd>{v}</dd>
                  </div>
                ))}
              </dl>
            )}
          </div>
          <Gallery items={item.gallery} title={title} />
          <div className="center-row">
            <Link to="/realisations" className="btn btn--ghost">
              <Icon name="arrow-left" size={18} /> {t('common.back')}
            </Link>
          </div>
        </div>
      </section>
      <CtaBand />
    </>
  );
}
