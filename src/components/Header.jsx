import { useEffect, useState } from 'react';
import { Link, useRouter } from '../lib/router.jsx';
import { useLang } from '../lib/i18n.jsx';
import { useSite } from '../lib/site.jsx';
import { telLink } from '../lib/format.js';
import Icon from './Icon.jsx';

export const NAV = [
  { to: '/', key: 'nav.home' },
  { to: '/a-propos', key: 'nav.about' },
  { to: '/services', key: 'nav.services' },
  { to: '/formations', key: 'nav.formations' },
  { to: '/realisations', key: 'nav.realisations' },
  { to: '/partenaires', key: 'nav.partners' },
  { to: '/facture', key: 'nav.invoice' },
  { to: '/contact', key: 'nav.contact' },
];

export default function Header() {
  const { path } = useRouter();
  const { t, lang, setLang } = useLang();
  const { settings } = useSite();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const overHero = path === '/';

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => setOpen(false), [path]);

  useEffect(() => {
    document.body.classList.toggle('menu-open', open);
    const onKey = (e) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  const solid = scrolled || !overHero || open;
  const company = settings?.company || {};
  const isActive = (to) => (to === '/' ? path === '/' : path === to || path.startsWith(`${to}/`));

  return (
    <header className={`site-header ${solid ? 'is-solid' : 'is-clear'} ${open ? 'is-open' : ''}`}>
      <div className="container site-header__bar">
        <Link to="/" className="brand" aria-label={company.name || 'RASSOUL BTP Services'}>
          <img
            src={solid && !open ? '/brand/logo-rassoul-btp.png' : '/brand/logo-rassoul-btp-light.png'}
            alt={company.name || 'RASSOUL BTP Services'}
            width="120"
            height="94"
          />
        </Link>

        <nav className="main-nav" aria-label="Navigation principale">
          {NAV.slice(1).map((item) => (
            <Link key={item.to} to={item.to} className={`main-nav__link ${isActive(item.to) ? 'is-active' : ''}`}>
              {t(item.key)}
            </Link>
          ))}
        </nav>

        <div className="site-header__actions">
          <button type="button" className="lang-switch" onClick={() => setLang(lang === 'fr' ? 'en' : 'fr')} aria-label={t('lang.switch')}>
            <Icon name="globe" size={16} />
            <span>{lang === 'fr' ? 'EN' : 'FR'}</span>
          </button>
          <Link to="/contact?type=devis" className="btn btn--primary btn--sm site-header__cta">
            {t('nav.quote')}
          </Link>
          <button
            type="button"
            className="burger"
            onClick={() => setOpen((o) => !o)}
            aria-expanded={open}
            aria-controls="mobile-menu"
            aria-label={open ? t('nav.close') : t('nav.menu')}
          >
            <Icon name={open ? 'close' : 'menu'} size={24} />
          </button>
        </div>
      </div>

      <div id="mobile-menu" className="mobile-menu" hidden={!open}>
        <nav className="mobile-menu__nav">
          {NAV.map((item, i) => (
            <Link
              key={item.to}
              to={item.to}
              className={`mobile-menu__link ${isActive(item.to) ? 'is-active' : ''}`}
              style={{ '--i': i }}
            >
              <span className="mobile-menu__num">{String(i + 1).padStart(2, '0')}</span>
              {t(item.key)}
            </Link>
          ))}
        </nav>
        <div className="mobile-menu__foot">
          {company.phone && (
            <a href={telLink(company.phone)} className="mobile-menu__contact">
              <Icon name="phone" size={18} /> {company.phone}
            </a>
          )}
          {company.emailPublic && (
            <a href={`mailto:${company.emailPublic}`} className="mobile-menu__contact">
              <Icon name="mail" size={18} /> {company.emailPublic}
            </a>
          )}
          <Link to="/contact?type=devis" className="btn btn--primary btn--block">
            {t('nav.quote')}
          </Link>
        </div>
      </div>
    </header>
  );
}
