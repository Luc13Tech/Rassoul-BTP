import { useEffect, useState } from 'react';
import { Link } from '../lib/router.jsx';
import { useLang } from '../lib/i18n.jsx';
import { useSite } from '../lib/site.jsx';
import { telLink, whatsappLink } from '../lib/format.js';
import Icon from './Icon.jsx';
import { NAV } from './Header.jsx';

const SOCIALS = ['facebook', 'linkedin', 'instagram', 'tiktok', 'youtube', 'x'];

export default function Footer() {
  const { t, tr } = useLang();
  const { settings, services = [], formations = [] } = useSite();
  const company = settings?.company || {};
  const [installEvt, setInstallEvt] = useState(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const onPrompt = (e) => {
      e.preventDefault();
      setInstallEvt(e);
    };
    window.addEventListener('beforeinstallprompt', onPrompt);
    return () => window.removeEventListener('beforeinstallprompt', onPrompt);
  }, []);

  const install = async () => {
    if (!installEvt) return;
    installEvt.prompt();
    await installEvt.userChoice.catch(() => null);
    setInstallEvt(null);
  };

  const share = async () => {
    const url = window.location.origin;
    try {
      if (navigator.share) {
        await navigator.share({ title: company.name, text: tr(company.slogan), url });
        return;
      }
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      /* partage annulé */
    }
  };

  const year = new Date().getFullYear();

  return (
    <footer className="site-footer">
      <div className="site-footer__beam" aria-hidden="true" />
      <div className="container site-footer__grid">
        <div className="site-footer__brand">
          <img src="/brand/logo-rassoul-btp-light.png" alt={company.name} width="150" height="118" loading="lazy" />
          <p className="site-footer__slogan">{tr(company.slogan)}</p>
          <p className="site-footer__about">{tr(settings?.footer?.about)}</p>
          <div className="socials">
            {SOCIALS.filter((s) => company.socials?.[s]).map((s) => (
              <a key={s} href={company.socials[s]} target="_blank" rel="noopener noreferrer" aria-label={s}>
                <Icon name={s} size={18} />
              </a>
            ))}
            {company.whatsapp && (
              <a href={whatsappLink(company.whatsapp)} target="_blank" rel="noopener noreferrer" aria-label="WhatsApp">
                <Icon name="whatsapp" size={18} />
              </a>
            )}
          </div>
        </div>

        <div>
          <h3 className="site-footer__title">{t('footer.links')}</h3>
          <ul className="site-footer__list">
            {NAV.map((n) => (
              <li key={n.to}>
                <Link to={n.to}>{t(n.key)}</Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h3 className="site-footer__title">{t('footer.services')}</h3>
          <ul className="site-footer__list">
            {services.slice(0, 8).map((s) => (
              <li key={s._id}>
                <Link to={`/services/${s.slug}`}>{tr(s.title)}</Link>
              </li>
            ))}
          </ul>
          <h3 className="site-footer__title site-footer__title--spaced">{t('footer.formations')}</h3>
          <ul className="site-footer__list">
            {formations.slice(0, 5).map((f) => (
              <li key={f._id}>
                <Link to={`/formations/${f.slug}`}>{tr(f.title)}</Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h3 className="site-footer__title">{t('contact.info')}</h3>
          <ul className="site-footer__contact">
            {tr(company.address) && (
              <li>
                <Icon name="map-pin" size={18} />
                <span>{tr(company.address)}</span>
              </li>
            )}
            {company.phone && (
              <li>
                <Icon name="phone" size={18} />
                <a href={telLink(company.phone)}>{company.phone}</a>
              </li>
            )}
            {company.emailPublic && (
              <li>
                <Icon name="mail" size={18} />
                <a href={`mailto:${company.emailPublic}`}>{company.emailPublic}</a>
              </li>
            )}
            {tr(company.hours) && (
              <li>
                <Icon name="clock" size={18} />
                <span className="pre-line">{tr(company.hours)}</span>
              </li>
            )}
          </ul>
          <div className="site-footer__app">
            {installEvt && (
              <button type="button" className="chip" onClick={install}>
                <Icon name="install" size={16} /> {t('footer.install')}
              </button>
            )}
            <button type="button" className="chip" onClick={share}>
              <Icon name="share" size={16} /> {copied ? t('footer.copied') : t('footer.share')}
            </button>
          </div>
        </div>
      </div>
      <div className="container site-footer__bottom">
        <span>
          © {year} {company.name}. {tr(settings?.footer?.copyright)}
        </span>
        {company.rc || company.ninea ? (
          <span>
            {company.rc ? `RC : ${company.rc}` : ''}
            {company.rc && company.ninea ? ' · ' : ''}
            {company.ninea ? `NINEA : ${company.ninea}` : ''}
          </span>
        ) : null}
      </div>
    </footer>
  );
}
