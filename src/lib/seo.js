import { useEffect } from 'react';

const ORIGIN = 'https://rassoul-btp-services.com';

function setMeta(attr, key, content) {
  if (content == null) return;
  let el = document.head.querySelector(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function setLink(rel, href, hreflang) {
  const sel = hreflang ? `link[rel="${rel}"][hreflang="${hreflang}"]` : `link[rel="${rel}"]:not([hreflang])`;
  let el = document.head.querySelector(sel);
  if (!el) {
    el = document.createElement('link');
    el.rel = rel;
    if (hreflang) el.hreflang = hreflang;
    document.head.appendChild(el);
  }
  el.href = href;
}

/** Met à jour titre, description, Open Graph, canonique et hreflang de la page */
export function useSeo({ title, description, image, path, lang, siteName = 'RASSOUL BTP Services', robots = 'index, follow, max-image-preview:large' }) {
  useEffect(() => {
    const fullTitle = title ? `${title} | ${siteName}` : siteName;
    document.title = fullTitle;
    const url = `${ORIGIN}${path || window.location.pathname}`;
    const img = image ? (image.startsWith('http') ? image : `${ORIGIN}${image}`) : `${ORIGIN}/brand/og-image.jpg`;
    if (description) {
      setMeta('name', 'description', description);
      setMeta('property', 'og:description', description);
    }
    setMeta('name', 'robots', robots);
    setMeta('property', 'og:title', fullTitle);
    setMeta('property', 'og:url', url);
    setMeta('property', 'og:image', img);
    setMeta('property', 'og:locale', lang === 'en' ? 'en_US' : 'fr_SN');
    setLink('canonical', lang === 'en' ? `${url}?lang=en` : url);
    setLink('alternate', url, 'fr');
    setLink('alternate', `${url}?lang=en`, 'en');
    setLink('alternate', url, 'x-default');
  }, [title, description, image, path, lang, siteName, robots]);
}
