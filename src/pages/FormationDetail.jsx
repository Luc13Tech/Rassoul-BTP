import { useEffect } from 'react';
import { Link, useRouter } from '../lib/router.jsx';
import { useLang } from '../lib/i18n.jsx';
import { useDetail } from '../lib/site.jsx';
import { useSeo } from '../lib/seo.js';
import { formatNumber } from '../lib/format.js';
import Icon from '../components/Icon.jsx';
import { PageHero, Img, Gallery } from '../components/ui.jsx';
import FormationSignup from '../components/FormationSignup.jsx';
import NotFound from './NotFound.jsx';

export default function FormationDetail({ params }) {
  const { t, tr, lang } = useLang();
  const { hash } = useRouter();
  const { item, others, loading } = useDetail('formations', params.slug);
  const title = tr(item?.title);
  useSeo({
    title: title || t('nav.formations'),
    description: [title, tr(item?.priceLabel), tr(item?.duration)].filter(Boolean).join(' · '),
    image: item?.cover?.url,
    path: `/formations/${params.slug}`,
    lang,
  });

  useEffect(() => {
    if (item && hash === '#inscription') {
      setTimeout(() => document.getElementById('inscription')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 150);
    }
  }, [item, hash]);

  if (!item && !loading) return <NotFound />;
  if (!item) return <div className="page-loader"><span className="page-loader__bar" /></div>;

  const facts = [
    ['formations.price', tr(item.priceLabel) || (item.price ? `${formatNumber(item.price, lang)} F` : '')],
    ['formations.monthly', tr(item.priceNote) || (item.monthly ? `${formatNumber(item.monthly, lang)} F` : '')],
    ['formations.duration', tr(item.duration)],
    ['formations.software', item.software],
  ].filter(([, v]) => v);

  return (
    <>
      <PageHero
        kicker={item.isPack ? tr(item.badge) || t('formations.pack') : t('formations.kicker')}
        title={title}
        subtitle={tr(item.summary)}
        crumbs={[{ label: t('nav.formations'), to: '/formations' }, { label: title }]}
        image={item.cover?.url}
      />

      <section className="section">
        <div className="container detail">
          <article className="detail__main">
            <dl className="facts reveal">
              {facts.map(([k, v]) => (
                <div key={k} className="facts__item">
                  <dt>{t(k)}</dt>
                  <dd>{v}</dd>
                </div>
              ))}
            </dl>

            <a href="#inscription" className="btn btn--primary btn--block jump-signup reveal">
              <Icon name="graduation" size={18} /> {item.isPack ? t('formations.signupPack') : t('formations.signup')}
            </a>

            {item.highlights?.length > 0 && (
              <div className="highlight-row reveal">
                {item.highlights.map((h, i) => (
                  <span key={i} className="highlight">
                    <Icon name="bolt" size={16} /> {tr(h)}
                  </span>
                ))}
              </div>
            )}

            {tr(item.description) && (
              <div className="prose reveal">
                {tr(item.description).split(/\n{2,}/).map((p, i) => (
                  <p key={i}>{p}</p>
                ))}
              </div>
            )}

            {item.program?.length > 0 && (
              <>
                <h2 className="detail__h2 reveal">{t('formations.program')}</h2>
                <ol className="program reveal">
                  {item.program.map((p, i) => (
                    <li key={i}>
                      <span className="program__num">{String(i + 1).padStart(2, '0')}</span>
                      <span>{tr(p)}</span>
                    </li>
                  ))}
                </ol>
              </>
            )}

            {item.cover?.url && (
              <div className="detail__cover reveal">
                <Img src={item.cover.url} alt={tr(item.cover.alt) || title} width={1400} />
              </div>
            )}
            <Gallery items={item.gallery} title={title} />

            {others.length > 0 && (
              <div className="others reveal">
                <h2 className="detail__h2">{t('common.otherFormations')}</h2>
                <div className="others__grid">
                  {others.map((o) => (
                    <Link key={o._id || o.slug} to={`/formations/${o.slug}`} className="other-card">
                      <span className="other-card__soft">{o.software}</span>
                      <strong>{tr(o.title)}</strong>
                      <span className="other-card__price">{tr(o.priceLabel) || `${formatNumber(o.price, lang)} F`}</span>
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </article>

          <aside className="detail__aside detail__aside--form" id="inscription">
            <div className="aside-card aside-card--form">
              <h2 className="aside-card__title">
                <Icon name="graduation" size={22} /> {t('formations.formTitle')}
              </h2>
              <FormationSignup formation={item} />
            </div>
          </aside>
        </div>
      </section>
    </>
  );
}
