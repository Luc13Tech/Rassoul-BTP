import { useMemo, useState } from 'react';
import { Link } from '../lib/router.jsx';
import { useLang } from '../lib/i18n.jsx';
import { useSite } from '../lib/site.jsx';
import { useSeo } from '../lib/seo.js';
import HeroVideo from '../components/HeroVideo.jsx';
import Icon from '../components/Icon.jsx';
import {
  SectionHead, Counter, Img, ServiceCard, FormationCard, RealisationCard, PartnersMarquee, CtaBand,
} from '../components/ui.jsx';

export default function Home() {
  const { t, tr, lang } = useLang();
  const { settings = {}, services = [], formations = [], realisations = [], categories = [], partners = [], years = 5 } = useSite();
  const yearsStat = settings.stats?.find((s) => s.kind === 'years');
  const hero = settings.hero || {};
  const about = settings.about || {};
  const sections = settings.sections || {};
  const [cat, setCat] = useState('all');

  useSeo({ title: '', description: tr(settings.seo?.description), path: '/', lang, siteName: tr(settings.seo?.title) || 'RASSOUL BTP Services' });

  const usedCats = useMemo(
    () => categories.filter((c) => realisations.some((r) => r.category?.slug === c.slug)),
    [categories, realisations]
  );
  const shownReal = (cat === 'all' ? realisations : realisations.filter((r) => r.category?.slug === cat)).slice(0, 6);
  const pack = formations.find((f) => f.isPack);
  const otherFormations = formations.filter((f) => !f.isPack).slice(0, pack ? 2 : 3);

  const title = tr(hero.title) || settings.company?.name || 'RASSOUL BTP Services';
  const [first, ...rest] = title.split(' ');
  const last = rest.pop();

  return (
    <>
      {/* ─── Accueil vidéo ─── */}
      <section className="hero" aria-label={title}>
        <HeroVideo hero={hero} />
        <div className="container hero__inner">
          <p className="hero__eyebrow">
            <span className="hero__beam" aria-hidden="true" />
            {tr(settings.company?.slogan)}
          </p>
          <h1 className="hero__title">
            <span className="hero__title-line">{[first, ...rest].join(' ')}</span>
            {last && <span className="hero__title-accent">{last}</span>}
          </h1>
          {tr(hero.text) && <p className="hero__text">{tr(hero.text)}</p>}
          <div className="hero__actions">
            {tr(hero.ctaPrimary?.label) && (
              <Link to={hero.ctaPrimary.link || '/contact'} className="btn btn--primary btn--lg">
                {tr(hero.ctaPrimary.label)} <Icon name="arrow-right" size={18} />
              </Link>
            )}
            {tr(hero.ctaSecondary?.label) && (
              <Link to={hero.ctaSecondary.link || '/formations'} className="btn btn--glass btn--lg">
                {tr(hero.ctaSecondary.label)}
              </Link>
            )}
          </div>
        </div>
        <a href="#apropos" className="hero__scroll" aria-label={t('common.scroll')}>
          <span>{t('common.scroll')}</span>
          <Icon name="chevron-down" size={18} />
        </a>
      </section>

      {/* ─── Chiffres clés ─── */}
      {settings.stats?.length > 0 && (
        <section className="stats" aria-label="Chiffres clés">
          <div className="container stats__grid">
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

      {/* ─── À propos ─── */}
      <section className="section about-teaser" id="apropos">
        <div className="container about-teaser__grid">
          <div className="about-mosaic reveal">
            {(about.images || []).slice(0, 4).map((img, i) => (
              <div key={i} className={`about-mosaic__cell about-mosaic__cell--${i + 1}`}>
                <Img src={img.url} alt={tr(img.alt)} width={700} />
              </div>
            ))}
            <div className="about-mosaic__badge">
              <span className="about-mosaic__badge-num">{years}</span>
              <span className="about-mosaic__badge-txt">{tr(yearsStat?.label) || t('about.years')}</span>
            </div>
          </div>
          <div className="about-teaser__text">
            <SectionHead kicker={tr(about.heading?.title)} title={tr(about.title)} />
            <p className="lead reveal">{tr(about.body)}</p>
            {tr(about.sloganText) && (
              <blockquote className="slogan-quote reveal">
                <Icon name="sun" size={22} />
                <p>{tr(about.sloganText)}</p>
              </blockquote>
            )}
            <Link to="/a-propos" className="link-arrow reveal">
              {t('common.more')} <Icon name="arrow-right" size={18} />
            </Link>
          </div>
        </div>
      </section>

      {/* ─── Services ─── */}
      <section className="section section--sand">
        <div className="container">
          <div className="section-bar">
            <SectionHead kicker={t('services.kicker')} title={tr(sections.services?.title)} subtitle={tr(sections.services?.subtitle)} />
            <Link to="/services" className="link-arrow reveal">
              {t('home.servicesCta')} <Icon name="arrow-right" size={18} />
            </Link>
          </div>
          <div className="services-grid services-grid--scroll">
            {services.slice(0, 8).map((s, i) => (
              <ServiceCard key={s._id} service={s} index={i} />
            ))}
          </div>
        </div>
      </section>

      {/* ─── Formations ─── */}
      {formations.length > 0 && (
        <section className="section section--dark formations-home">
          <div className="formations-home__glow" aria-hidden="true" />
          <div className="container">
            <div className="section-bar">
              <SectionHead light kicker={t('formations.kicker')} title={tr(sections.formations?.title)} subtitle={tr(sections.formations?.subtitle)} />
              <Link to="/formations" className="link-arrow link-arrow--light reveal">
                {t('home.formationsCta')} <Icon name="arrow-right" size={18} />
              </Link>
            </div>
            <div className="formations-grid formations-grid--scroll">
              {pack && <FormationCard formation={pack} index={0} />}
              {otherFormations.map((f, i) => (
                <FormationCard key={f._id} formation={f} index={i + 1} />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ─── Réalisations ─── */}
      {realisations.length > 0 && (
        <section className="section">
          <div className="container">
            <SectionHead align="center" kicker={t('realisations.kicker')} title={tr(sections.realisations?.title)} subtitle={tr(sections.realisations?.subtitle)} />
            <div className="filters reveal" role="tablist">
              <button type="button" role="tab" aria-selected={cat === 'all'} className={`filter ${cat === 'all' ? 'is-active' : ''}`} onClick={() => setCat('all')}>
                {t('realisations.all')}
              </button>
              {usedCats.map((c) => (
                <button key={c._id} type="button" role="tab" aria-selected={cat === c.slug} className={`filter ${cat === c.slug ? 'is-active' : ''}`} onClick={() => setCat(c.slug)}>
                  {tr(c.name)}
                </button>
              ))}
            </div>
            <div className="real-grid">
              {shownReal.map((r, i) => (
                <RealisationCard key={r._id} item={r} index={i} />
              ))}
            </div>
            <div className="center-row reveal">
              <Link to="/realisations" className="btn btn--ghost">
                {t('home.realisationsCta')} <Icon name="arrow-right" size={18} />
              </Link>
            </div>
          </div>
        </section>
      )}

      {/* ─── Facture ─── */}
      <section className="section section--tight">
        <div className="container">
          <div className="invoice-teaser reveal">
            <div className="invoice-teaser__paper" aria-hidden="true">
              <img src="/brand/logo-rassoul-btp.png" alt="" />
              <span className="invoice-teaser__line invoice-teaser__line--w60" />
              <span className="invoice-teaser__line invoice-teaser__line--w40" />
              <span className="invoice-teaser__rows">
                <span /><span /><span />
              </span>
              <span className="invoice-teaser__total">FCFA</span>
            </div>
            <div className="invoice-teaser__text">
              <span className="kicker">{t('invoice.kicker')}</span>
              <h2 className="section-title">{t('home.invoiceTitle')}</h2>
              <p className="lead">{t('home.invoiceText')}</p>
              <Link to="/facture" className="btn btn--primary">
                <Icon name="file-text" size={18} /> {t('home.invoiceCta')}
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ─── Partenaires ─── */}
      {partners.length > 0 && (
        <section className="section section--sand section--tight">
          <div className="container">
            <SectionHead align="center" kicker={t('partners.kicker')} title={tr(sections.partners?.title)} subtitle={tr(sections.partners?.subtitle)} />
          </div>
          <PartnersMarquee partners={partners} />
        </section>
      )}

      <CtaBand />
    </>
  );
}
