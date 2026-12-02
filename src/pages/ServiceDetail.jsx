import { Link } from '../lib/router.jsx';
import { useLang } from '../lib/i18n.jsx';
import { useSite, useDetail } from '../lib/site.jsx';
import { useSeo } from '../lib/seo.js';
import { whatsappLink } from '../lib/format.js';
import Icon from '../components/Icon.jsx';
import { PageHero, Img, Gallery, CtaBand } from '../components/ui.jsx';
import NotFound from './NotFound.jsx';

export default function ServiceDetail({ params }) {
  const { t, tr, lang } = useLang();
  const { settings } = useSite();
  const { item, others, loading, missing } = useDetail('services', params.slug);
  const title = tr(item?.title);
  useSeo({ title: title || t('nav.services'), description: tr(item?.summary), image: item?.cover?.url, path: `/services/${params.slug}`, lang });

  if (!item && !loading) return <NotFound />;
  if (!item) return <div className="page-loader"><span className="page-loader__bar" /></div>;
  if (missing && !item) return <NotFound />;

  const description = tr(item.description) || tr(item.summary);
  const wa = settings?.company?.whatsapp;
  const waText = lang === 'en' ? `Hello, I would like a quote for: ${title}.` : `Bonjour, je souhaite un devis pour : ${title}.`;

  return (
    <>
      <PageHero
        kicker={t('services.kicker')}
        title={title}
        subtitle={tr(item.summary)}
        crumbs={[{ label: t('nav.services'), to: '/services' }, { label: title }]}
        image={item.cover?.url}
      />
      <section className="section">
        <div className="container detail">
          <article className="detail__main">
            <div className="detail__icon reveal">
              <Icon name={item.icon} size={40} strokeWidth={1.3} />
            </div>
            <div className="prose reveal">
              {description.split(/\n{2,}/).map((p, i) => (
                <p key={i}>{p}</p>
              ))}
            </div>
            {item.features?.length > 0 && (
              <>
                <h2 className="detail__h2 reveal">{t('services.features')}</h2>
                <ul className="check-list check-list--cols reveal">
                  {item.features.map((f, i) => (
                    <li key={i}>
                      <Icon name="check" size={16} />
                      <span>{tr(f)}</span>
                    </li>
                  ))}
                </ul>
              </>
            )}
            {item.cover?.url && (
              <div className="detail__cover reveal">
                <Img src={item.cover.url} alt={tr(item.cover.alt) || title} width={1400} />
              </div>
            )}
            <Gallery items={item.gallery} title={title} />
          </article>

          <aside className="detail__aside">
            <div className="aside-card reveal">
              <h3>{t('services.cta')}</h3>
              <Link to={`/contact?type=devis&service=${item.slug}`} className="btn btn--primary btn--block">
                {t('nav.quote')} <Icon name="arrow-right" size={18} />
              </Link>
              {wa && (
                <a href={whatsappLink(wa, waText)} target="_blank" rel="noopener noreferrer" className="btn btn--whatsapp btn--block">
                  <Icon name="whatsapp" size={18} /> WhatsApp
                </a>
              )}
            </div>
            {others.length > 0 && (
              <div className="aside-card aside-card--list reveal">
                <h3>{t('common.otherServices')}</h3>
                <ul>
                  {others.map((o) => (
                    <li key={o._id || o.slug}>
                      <Link to={`/services/${o.slug}`}>
                        <Icon name={o.icon} size={18} /> {tr(o.title)}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </aside>
        </div>
      </section>
      <CtaBand />
    </>
  );
}
