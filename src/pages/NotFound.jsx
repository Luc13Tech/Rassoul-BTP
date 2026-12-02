import { Link } from '../lib/router.jsx';
import { useLang } from '../lib/i18n.jsx';
import { useSeo } from '../lib/seo.js';
import Icon from '../components/Icon.jsx';

export default function NotFound() {
  const { t, lang } = useLang();
  useSeo({ title: t('notFound.title'), lang, robots: 'noindex' });
  return (
    <section className="not-found">
      <div className="container not-found__inner">
        <span className="not-found__code">404</span>
        <h1>{t('notFound.title')}</h1>
        <p>{t('notFound.text')}</p>
        <Link to="/" className="btn btn--primary">
          <Icon name="home" size={18} /> {t('notFound.cta')}
        </Link>
      </div>
    </section>
  );
}
