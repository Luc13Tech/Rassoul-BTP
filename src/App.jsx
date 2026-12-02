import { lazy, Suspense, useEffect } from 'react';
import { RouterProvider, useRouter, matchPath } from './lib/router.jsx';
import { LangProvider } from './lib/i18n.jsx';
import { SiteProvider } from './lib/site.jsx';
import { initReveal } from './lib/reveal.js';
import Header from './components/Header.jsx';
import Footer from './components/Footer.jsx';
import { WhatsAppFloat } from './components/ui.jsx';
import Home from './pages/Home.jsx';
import { ADMIN_BASE } from './admin/config.js';

const About = lazy(() => import('./pages/About.jsx'));
const Services = lazy(() => import('./pages/Services.jsx'));
const ServiceDetail = lazy(() => import('./pages/ServiceDetail.jsx'));
const Formations = lazy(() => import('./pages/Formations.jsx'));
const FormationDetail = lazy(() => import('./pages/FormationDetail.jsx'));
const Realisations = lazy(() => import('./pages/Realisations.jsx'));
const RealisationDetail = lazy(() => import('./pages/RealisationDetail.jsx'));
const Partners = lazy(() => import('./pages/Partners.jsx'));
const Invoice = lazy(() => import('./pages/Invoice.jsx'));
const Contact = lazy(() => import('./pages/Contact.jsx'));
const NotFound = lazy(() => import('./pages/NotFound.jsx'));
// Administration : chargée uniquement sur /secret, jamais pour les visiteurs du site
const AdminApp = lazy(() => import('./admin/AdminApp.jsx'));

const ROUTES = [
  ['/', Home],
  ['/a-propos', About],
  ['/services', Services],
  ['/services/:slug', ServiceDetail],
  ['/formations', Formations],
  ['/formations/:slug', FormationDetail],
  ['/realisations', Realisations],
  ['/realisations/:slug', RealisationDetail],
  ['/partenaires', Partners],
  ['/facture', Invoice],
  ['/contact', Contact],
];

function Routes() {
  const { path } = useRouter();
  for (const [pattern, Page] of ROUTES) {
    const params = matchPath(pattern, path);
    if (params) return <Page key={path} params={params} />;
  }
  return <NotFound />;
}

function PageLoader() {
  return (
    <div className="page-loader" aria-busy="true">
      <span className="page-loader__bar" />
    </div>
  );
}

function PublicSite() {
  useEffect(() => initReveal(), []);
  return (
    <LangProvider>
      <SiteProvider>
        <a href="#contenu" className="skip-link">
          Aller au contenu
        </a>
        <Header />
        <main id="contenu">
          <Suspense fallback={<PageLoader />}>
            <Routes />
          </Suspense>
        </main>
        <Footer />
        <WhatsAppFloat />
      </SiteProvider>
    </LangProvider>
  );
}

function Shell() {
  const { path } = useRouter();
  if (path === ADMIN_BASE || path.startsWith(`${ADMIN_BASE}/`)) {
    return (
      <Suspense fallback={<PageLoader />}>
        <AdminApp />
      </Suspense>
    );
  }
  return <PublicSite />;
}

export default function App() {
  return (
    <RouterProvider>
      <Shell />
    </RouterProvider>
  );
}
