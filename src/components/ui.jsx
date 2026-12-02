import { useEffect, useRef, useState } from 'react';
import { Link } from '../lib/router.jsx';
import { useLang } from '../lib/i18n.jsx';
import { useSite } from '../lib/site.jsx';
import { formatNumber, whatsappLink } from '../lib/format.js';
import { cdn } from '../lib/media.js';
import Icon from './Icon.jsx';

/** En-tête de section : petit surtitre, titre, sous-titre */
export function SectionHead({ kicker, title, subtitle, align = 'left', light = false }) {
  return (
    <div className={`section-head section-head--${align} ${light ? 'section-head--light' : ''} reveal`}>
      {kicker && <span className="kicker">{kicker}</span>}
      {title && <h2 className="section-title">{title}</h2>}
      {subtitle && <p className="section-subtitle">{subtitle}</p>}
    </div>
  );
}

/** Bandeau de titre des pages intérieures */
export function PageHero({ kicker, title, subtitle, crumbs = [], image }) {
  const { t } = useLang();
  return (
    <section className="page-hero">
      {image && <img className="page-hero__img" src={cdn(image, { width: 1600 })} alt="" aria-hidden="true" />}
      <div className="page-hero__shade" aria-hidden="true" />
      <div className="page-hero__lines" aria-hidden="true" />
      <div className="container page-hero__inner">
        <nav className="crumbs" aria-label="Fil d'Ariane">
          <Link to="/">{t('nav.home')}</Link>
          {crumbs.map((c) => (
            <span key={c.label}>
              <span className="crumbs__sep">/</span>
              {c.to ? <Link to={c.to}>{c.label}</Link> : <span aria-current="page">{c.label}</span>}
            </span>
          ))}
        </nav>
        {kicker && <span className="kicker kicker--light">{kicker}</span>}
        <h1 className="page-hero__title">{title}</h1>
        {subtitle && <p className="page-hero__subtitle">{subtitle}</p>}
      </div>
    </section>
  );
}

/** Compteur animé lorsqu'il devient visible */
export function Counter({ value = 0, suffix = '' }) {
  const { lang } = useLang();
  const ref = useRef(null);
  const [n, setN] = useState(0);
  useEffect(() => {
    const el = ref.current;
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (!el || reduce || !('IntersectionObserver' in window)) {
      setN(value);
      return undefined;
    }
    let raf;
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        io.disconnect();
        const start = performance.now();
        const dur = 1600;
        const step = (now) => {
          const p = Math.min(1, (now - start) / dur);
          setN(Math.round(value * (1 - (1 - p) ** 3)));
          if (p < 1) raf = requestAnimationFrame(step);
        };
        raf = requestAnimationFrame(step);
      },
      { threshold: 0.4 }
    );
    io.observe(el);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [value]);
  return (
    <span ref={ref} className="counter">
      {formatNumber(n, lang)}
      {suffix}
    </span>
  );
}

/** Image avec chargement différé et repli élégant */
export function Img({ src, alt = '', width = 1000, className = '', ...rest }) {
  const [failed, setFailed] = useState(false);
  if (!src || failed) {
    return (
      <div className={`img-fallback ${className}`} role="img" aria-label={alt}>
        <img src="/brand/logo-mark.png" alt="" aria-hidden="true" />
      </div>
    );
  }
  return <img src={cdn(src, { width })} alt={alt} loading="lazy" decoding="async" className={className} onError={() => setFailed(true)} {...rest} />;
}

export function ServiceCard({ service, index = 0 }) {
  const { t, tr } = useLang();
  return (
    <Link to={`/services/${service.slug}`} className="service-card reveal" style={{ '--d': `${(index % 4) * 70}ms` }}>
      <span className="service-card__num">{String(index + 1).padStart(2, '0')}</span>
      <span className="service-card__icon">
        <Icon name={service.icon} size={30} strokeWidth={1.4} />
      </span>
      <h3 className="service-card__title">{tr(service.title)}</h3>
      <p className="service-card__text">{tr(service.summary)}</p>
      <span className="service-card__more">
        {t('common.more')} <Icon name="arrow-right" size={16} />
      </span>
    </Link>
  );
}

export function FormationCard({ formation, index = 0 }) {
  const { t, tr, lang } = useLang();
  const program = (formation.program || []).slice(0, formation.isPack ? 8 : 4);
  return (
    <article className={`formation-card reveal ${formation.isPack ? 'formation-card--pack' : ''}`} style={{ '--d': `${(index % 3) * 80}ms` }}>
      {formation.isPack && (
        <span className="formation-card__badge">
          <Icon name="crown" size={14} /> {tr(formation.badge) || t('formations.pack')}
        </span>
      )}
      <div className="formation-card__head">
        {formation.software && <span className="formation-card__soft">{formation.software}</span>}
        <h3 className="formation-card__title">
          <Link to={`/formations/${formation.slug}`}>{tr(formation.title)}</Link>
        </h3>
        <div className="formation-card__price">{tr(formation.priceLabel) || `${formatNumber(formation.price, lang)} F`}</div>
        <div className="formation-card__meta">
          {tr(formation.priceNote) && <span>{tr(formation.priceNote)}</span>}
          {tr(formation.duration) && (
            <span>
              <Icon name="clock" size={14} /> {t('formations.duration')} : {tr(formation.duration)}
            </span>
          )}
        </div>
      </div>
      <ul className="check-list">
        {program.map((p, i) => (
          <li key={i}>
            <Icon name="check" size={16} />
            <span>{tr(p)}</span>
          </li>
        ))}
      </ul>
      <div className="formation-card__foot">
        <Link to={`/formations/${formation.slug}`} className="btn btn--ghost btn--sm">
          {t('formations.details')}
        </Link>
        <Link to={`/formations/${formation.slug}#inscription`} className="btn btn--primary btn--sm">
          {formation.isPack ? t('formations.signupPack') : t('formations.signup')}
        </Link>
      </div>
    </article>
  );
}

export function RealisationCard({ item, index = 0 }) {
  const { tr } = useLang();
  return (
    <Link to={`/realisations/${item.slug}`} className="real-card reveal" style={{ '--d': `${(index % 3) * 80}ms` }}>
      <div className="real-card__media">
        <Img src={item.cover?.url} alt={tr(item.cover?.alt) || tr(item.title)} width={900} />
      </div>
      <div className="real-card__body">
        {item.category?.name && <span className="real-card__cat">{tr(item.category.name)}</span>}
        <h3 className="real-card__title">{tr(item.title)}</h3>
        <p className="real-card__text">{tr(item.description)}</p>
      </div>
      <span className="real-card__arrow" aria-hidden="true">
        <Icon name="arrow-up-right" size={20} />
      </span>
    </Link>
  );
}

export function PartnersMarquee({ partners = [] }) {
  if (!partners.length) return null;
  const row = [...partners, ...partners];
  return (
    <div className="marquee" aria-label="Partenaires">
      <div className="marquee__track" style={{ '--n': partners.length }}>
        {row.map((p, i) => (
          <PartnerTile key={`${p._id}-${i}`} partner={p} hidden={i >= partners.length} />
        ))}
      </div>
    </div>
  );
}

export function PartnerTile({ partner, hidden = false }) {
  const content = partner.logo?.url ? (
    <img src={cdn(partner.logo.url, { width: 320 })} alt={partner.name} loading="lazy" />
  ) : (
    <span className="partner-tile__name">{partner.name}</span>
  );
  const props = { className: 'partner-tile', 'aria-hidden': hidden || undefined, tabIndex: hidden ? -1 : undefined };
  return partner.website ? (
    <a href={partner.website} target="_blank" rel="noopener noreferrer" title={partner.name} {...props}>
      {content}
    </a>
  ) : (
    <div title={partner.name} {...props}>
      {content}
    </div>
  );
}

/** Bouton WhatsApp flottant */
export function WhatsAppFloat() {
  const { t, lang } = useLang();
  const { settings } = useSite();
  const n = settings?.company?.whatsapp;
  if (!n) return null;
  const text = lang === 'en' ? 'Hello RASSOUL BTP Services, I would like some information.' : 'Bonjour RASSOUL BTP Services, je souhaite avoir des informations.';
  return (
    <a className="wa-float" href={whatsappLink(n, text)} target="_blank" rel="noopener noreferrer" aria-label={t('common.whatsapp')}>
      <Icon name="whatsapp" size={28} />
    </a>
  );
}

/** Champ de formulaire avec libellé et message d'erreur */
export function Field({ label, error, hint, required, children, className = '' }) {
  const { t } = useLang();
  return (
    <label className={`field ${error ? 'has-error' : ''} ${className}`}>
      <span className="field__label">
        {label}
        {required ? <span className="field__req" aria-label={t('common.required')}> *</span> : null}
      </span>
      {children}
      {hint && !error && <span className="field__hint">{hint}</span>}
      {error && <span className="field__error">{error}</span>}
    </label>
  );
}

/** Galerie avec visionneuse plein écran */
export function Gallery({ items = [], title = '' }) {
  const { tr } = useLang();
  const [open, setOpen] = useState(-1);
  useEffect(() => {
    if (open < 0) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') setOpen(-1);
      if (e.key === 'ArrowRight') setOpen((i) => (i + 1) % items.length);
      if (e.key === 'ArrowLeft') setOpen((i) => (i - 1 + items.length) % items.length);
    };
    window.addEventListener('keydown', onKey);
    document.body.classList.add('menu-open');
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.classList.remove('menu-open');
    };
  }, [open, items.length]);
  if (!items.length) return null;
  const cur = items[open];
  return (
    <>
      <div className="gallery">
        {items.map((m, i) => (
          <button type="button" key={i} className="gallery__item reveal" onClick={() => setOpen(i)} aria-label={`${title} ${i + 1}`}>
            {m.resourceType === 'video' ? (
              <video src={cdn(m.url, { video: true })} muted playsInline preload="metadata" />
            ) : (
              <Img src={m.url} alt={tr(m.alt) || title} width={700} />
            )}
            {m.resourceType === 'video' && (
              <span className="gallery__play">
                <Icon name="play" size={22} />
              </span>
            )}
          </button>
        ))}
      </div>
      {cur && (
        <div className="lightbox" role="dialog" aria-modal="true" onClick={() => setOpen(-1)}>
          <button type="button" className="lightbox__close" aria-label="Fermer" onClick={() => setOpen(-1)}>
            <Icon name="close" size={26} />
          </button>
          <div className="lightbox__stage" onClick={(e) => e.stopPropagation()}>
            {cur.resourceType === 'video' ? (
              <video src={cdn(cur.url, { video: true })} controls autoPlay playsInline />
            ) : (
              <img src={cdn(cur.url, { width: 1800 })} alt={tr(cur.alt) || title} />
            )}
          </div>
          {items.length > 1 && (
            <>
              <button type="button" className="lightbox__nav lightbox__nav--prev" aria-label="Précédent" onClick={(e) => { e.stopPropagation(); setOpen((i) => (i - 1 + items.length) % items.length); }}>
                <Icon name="arrow-left" size={24} />
              </button>
              <button type="button" className="lightbox__nav lightbox__nav--next" aria-label="Suivant" onClick={(e) => { e.stopPropagation(); setOpen((i) => (i + 1) % items.length); }}>
                <Icon name="arrow-right" size={24} />
              </button>
            </>
          )}
        </div>
      )}
    </>
  );
}

/** Bandeau d'appel à l'action */
export function CtaBand() {
  const { t } = useLang();
  const { settings } = useSite();
  const wa = settings?.company?.whatsapp;
  return (
    <section className="cta-band">
      <div className="cta-band__beam" aria-hidden="true" />
      <div className="container cta-band__inner reveal">
        <div>
          <h2 className="cta-band__title">{t('home.ctaTitle')}</h2>
          <p className="cta-band__text">{t('home.ctaText')}</p>
        </div>
        <div className="cta-band__actions">
          <Link to="/contact?type=devis" className="btn btn--primary">
            {t('nav.quote')} <Icon name="arrow-right" size={18} />
          </Link>
          {wa && (
            <a href={whatsappLink(wa)} target="_blank" rel="noopener noreferrer" className="btn btn--outline-light">
              <Icon name="whatsapp" size={18} /> WhatsApp
            </a>
          )}
        </div>
      </div>
    </section>
  );
}
