import { Link } from '../lib/router.jsx';
import { useLang } from '../lib/i18n.jsx';
import { useSite } from '../lib/site.jsx';
import { useSeo } from '../lib/seo.js';
import Icon from '../components/Icon.jsx';
import { PageHero, SectionHead, Counter, Img, CtaBand } from '../components/ui.jsx';

export default function About() {
  const { t, tr, lang } = useLang();
  const { settings = {}, services = [] } = useSite();
  const about = settings.about || {};
  const title = tr(about.heading?.title) || t('nav.about');
  useSeo({ title, description: tr(about.body).slice(0, 160), path: '/a-propos', lang });

  return (
    <>
      <PageHero title={title} subtitle={tr(about.heading?.subtitle)} crumbs={[{ label: title }]} image={about.images?.[1]?.url} />

      <section className="section">
        <div className="container about-page">
          <div className="about-page__text">
            <SectionHead kicker={settings.company?.name} title={tr(about.title)} />
            <p className="lead reveal">{tr(about.body)}</p>
            {tr(about.extra) && <p className="reveal">{tr(about.extra)}</p>}
          </div>
          <div className="about-page__images">
            {(about.images || []).slice(0, 4).map((img, i) => (
              <figure key={i} className={`about-page__fig about-page__fig--${i + 1} reveal`} style={{ '--d': `${i * 90}ms` }}>
                <Img src={img.url} alt={tr(img.alt)} width={800} />
                {tr(img.alt) && <figcaption>{tr(img.alt)}</figcaption>}
              </figure>
            ))}
          </div>
        </div>
      </section>

      {tr(about.sloganText) && (
        <section className="slogan-band">
          <div className="container slogan-band__inner reveal">
            <span className="kicker kicker--light">{t('about.slogan')}</span>
            <p className="slogan-band__quote">« {tr(settings.company?.slogan)} »</p>
            <p className="slogan-band__text">{tr(about.sloganText)}</p>
          </div>
        </section>
      )}

      {settings.stats?.length > 0 && (
        <section className="section section--tight">
          <div className="container stats__grid stats__grid--flat">
            {settings.stats.map((s, i) => (
              <div className="stat reveal" key={i} style={{ '--d': `${i * 90}ms` }}>
                <span className="stat__icon">
                  <Icon name={s.icon || 'award'} size={26} strokeWidth={1.4} />
                </span>
                <span className="stat__value">
                  <Counter value={s.value} suffix={s.suffix} />
                </span>
                <span className="stat__label">{tr(s.label)}</span>
              </div>
            ))}
          </div>
        </section>
      )}

      <section className="section section--sand">
        <div className="container">
          <SectionHead kicker={t('about.values')} title={tr(settings.sections?.services?.title)} />
          <ul className="domain-list">
            {services.map((s, i) => (
              <li key={s._id} className="reveal" style={{ '--d': `${(i % 4) * 60}ms` }}>
                <Link to={`/services/${s.slug}`}>
                  <Icon name={s.icon} size={22} strokeWidth={1.5} />
                  <span>{tr(s.title)}</span>
                  <Icon name="arrow-right" size={16} />
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <CtaBand />
    </>
  );
}
