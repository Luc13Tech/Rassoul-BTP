import { useCallback, useEffect, useState } from 'react';
import Icon from '../components/Icon.jsx';
import { Link, useRouter } from '../lib/router.jsx';
import { get, post, onUnauthorized, setToken } from './api.js';
import { ADMIN_BASE } from './config.js';
import { ToastProvider, ConfirmProvider, Spinner, Empty } from './kit.jsx';
import { COLLECTIONS, SETTINGS_PAGES } from './schemas.js';
import { Login, FirstPassword, Account } from './pages/Auth.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Messages from './pages/Messages.jsx';
import Invoices from './pages/Invoices.jsx';
import Collection from './pages/Collection.jsx';
import SettingsPage from './pages/SettingsPage.jsx';
import MediaLibrary from './pages/MediaLibrary.jsx';
import { Admins, Logs } from './pages/Accounts.jsx';
import './admin.css';

const NAV = [
  { group: null, items: [{ to: '', label: 'Tableau de bord', icon: 'home' }] },
  {
    group: 'Activité',
    items: [
      { to: '/demandes', label: 'Demandes', icon: 'mail', badge: 'newMessages' },
      { to: '/factures', label: 'Factures', icon: 'file-text' },
    ],
  },
  {
    group: 'Contenu',
    items: [
      { to: '/settings/accueil', label: SETTINGS_PAGES.accueil.title, icon: 'play' },
      { to: '/services', label: 'Services', icon: 'hard-hat' },
      { to: '/formations', label: 'Formations', icon: 'graduation' },
      { to: '/realisations', label: 'Réalisations', icon: 'building' },
      { to: '/categories', label: 'Catégories', icon: 'layer-group' },
      { to: '/partners', label: 'Partenaires', icon: 'users' },
      { to: '/settings/apropos', label: 'À propos', icon: 'sun' },
      { to: '/settings/sections', label: 'Titres & textes', icon: 'pencil-ruler' },
      { to: '/medias', label: 'Médiathèque', icon: 'image' },
    ],
  },
  {
    group: 'Réglages',
    items: [
      { to: '/settings/coordonnees', label: 'Coordonnées', icon: 'phone' },
      { to: '/settings/facturation', label: 'Réglages facture', icon: 'printer' },
      { to: '/settings/seo', label: 'Référencement', icon: 'globe' },
      { to: '/admins', label: 'Administrateurs', icon: 'crown', superadmin: true },
      { to: '/journal', label: 'Journal', icon: 'clock', superadmin: true },
      { to: '/compte', label: 'Mon compte', icon: 'users' },
    ],
  },
];

function useNoIndex() {
  useEffect(() => {
    document.title = 'Administration — RASSOUL BTP Services';
    let el = document.head.querySelector('meta[name="robots"]');
    if (!el) {
      el = document.createElement('meta');
      el.name = 'robots';
      document.head.appendChild(el);
    }
    el.content = 'noindex, nofollow';
    document.documentElement.lang = 'fr';
    document.body.classList.add('is-admin');
    return () => document.body.classList.remove('is-admin');
  }, []);
}

export default function AdminApp() {
  useNoIndex();
  const [admin, setAdmin] = useState(undefined);
  const [booting, setBooting] = useState(true);

  useEffect(() => {
    get('/auth/me')
      .then((d) => setAdmin(d.admin))
      .catch(() => setAdmin(null))
      .finally(() => setBooting(false));
    return onUnauthorized(() => setAdmin(null));
  }, []);

  const logout = useCallback(async () => {
    try {
      await post('/auth/logout');
    } catch {
      /* déjà déconnecté */
    }
    setToken('');
    setAdmin(null);
  }, []);

  return (
    <ToastProvider>
      <ConfirmProvider>
        {booting ? (
          <div className="a-auth">
            <Spinner label="Ouverture de l’administration… (le serveur peut mettre jusqu’à une minute à se réveiller)" />
          </div>
        ) : !admin ? (
          <Login onLogged={setAdmin} />
        ) : admin.mustChangePassword ? (
          <FirstPassword admin={admin} onDone={setAdmin} onLogout={logout} />
        ) : (
          <Layout admin={admin} setAdmin={setAdmin} logout={logout} />
        )}
      </ConfirmProvider>
    </ToastProvider>
  );
}

function Layout({ admin, setAdmin, logout }) {
  const { path } = useRouter();
  const [open, setOpen] = useState(false);
  const [counts, setCounts] = useState({});
  const sub = path.slice(ADMIN_BASE.length) || '';

  useEffect(() => setOpen(false), [path]);
  useEffect(() => {
    get('/admin/dashboard')
      .then((d) => setCounts(d.counts))
      .catch(() => {});
  }, [path]);

  const isActive = (to) => (to === '' ? sub === '' || sub === '/' : sub === to || sub.startsWith(`${to}/`));

  return (
    <div className={`a-shell ${open ? 'is-open' : ''}`}>
      <aside className="a-side" aria-label="Menu de l’administration">
        <div className="a-side__brand">
          <img src="/brand/logo-rassoul-btp-light.png" alt="RASSOUL BTP Services" />
          <span>Administration</span>
        </div>
        <nav className="a-side__nav">
          {NAV.map((g) => (
            <div key={g.group || 'main'} className="a-side__group">
              {g.group && <span className="a-side__label">{g.group}</span>}
              {g.items
                .filter((it) => !it.superadmin || admin.role === 'superadmin')
                .map((it) => (
                  <Link key={it.to} to={`${ADMIN_BASE}${it.to}`} className={`a-side__link ${isActive(it.to) ? 'is-active' : ''}`}>
                    <Icon name={it.icon} size={18} />
                    <span>{it.label}</span>
                    {it.badge && counts[it.badge] > 0 && <span className="a-side__badge">{counts[it.badge]}</span>}
                  </Link>
                ))}
            </div>
          ))}
        </nav>
        <div className="a-side__foot">
          <a href="/" target="_blank" rel="noopener noreferrer" className="a-side__link">
            <Icon name="arrow-up-right" size={18} />
            <span>Voir le site</span>
          </a>
          <button type="button" className="a-side__link" onClick={logout}>
            <Icon name="close" size={18} />
            <span>Se déconnecter</span>
          </button>
        </div>
      </aside>
      <div className="a-side__veil" onClick={() => setOpen(false)} aria-hidden="true" />

      <div className="a-main">
        <header className="a-top">
          <button type="button" className="a-icon-btn a-top__burger" onClick={() => setOpen((o) => !o)} aria-label="Menu">
            <Icon name={open ? 'close' : 'menu'} size={22} />
          </button>
          <span className="a-top__title">RASSOUL BTP · Administration</span>
          <Link to={`${ADMIN_BASE}/compte`} className="a-top__user">
            <span className="a-top__avatar">{admin.name.slice(0, 1).toUpperCase()}</span>
            <span className="a-top__name">{admin.name}</span>
          </Link>
        </header>
        <main className="a-content">
          <AdminRoutes sub={sub} admin={admin} setAdmin={setAdmin} />
        </main>
      </div>
    </div>
  );
}

function AdminRoutes({ sub, admin, setAdmin }) {
  const parts = sub.split('/').filter(Boolean);
  const [first, second] = parts;
  if (!first) return <Dashboard admin={admin} />;
  if (first === 'demandes') return <Messages />;
  if (first === 'factures') return <Invoices />;
  if (first === 'medias') return <MediaLibrary />;
  if (first === 'settings') return <SettingsPage section={second} />;
  if (first === 'compte') return <Account admin={admin} onUpdated={setAdmin} onLogout={() => { setToken(''); setAdmin(null); }} />;
  if (first === 'admins' && admin.role === 'superadmin') return <Admins me={admin} />;
  if (first === 'journal' && admin.role === 'superadmin') return <Logs />;
  if (COLLECTIONS[first]) return <Collection kind={first} id={second} />;
  return (
    <Empty icon="close">
      Page introuvable. <Link to={ADMIN_BASE}>Retour au tableau de bord</Link>
    </Empty>
  );
}
