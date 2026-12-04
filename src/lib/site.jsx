import { createContext, useContext, useEffect, useState } from 'react';
import { getPublic } from './api.js';
import fallback from '../data/fallback.json';

/**
 * Données globales du site : chargées en une requête depuis l'API.
 * Si l'API est injoignable, la copie de secours intégrée prend le relais
 * pour que le site reste toujours consultable.
 */
const SiteCtx = createContext(null);

const TOKEN = /\{\s*ann[ée]es\s*\}/gi;

/** Remplace {annees} par le nombre d'années d'expérience dans tous les textes */
export function fillYears(value, years) {
  if (typeof value === 'string') return value.replace(TOKEN, String(years));
  if (Array.isArray(value)) return value.map((v) => fillYears(v, years));
  if (value && typeof value === 'object') {
    const out = {};
    for (const [k, v] of Object.entries(value)) out[k] = fillYears(v, years);
    return out;
  }
  return value;
}

export const yearsOf = (settings) => {
  const y = Number(settings?.company?.yearsExperience);
  if (Number.isFinite(y) && y >= 0) return y;
  const stat = (settings?.stats || []).find((s) => s.kind === 'years' || s.icon === 'award');
  return stat?.value ?? 5;
};

/** Prépare les données reçues : jetons remplacés, chiffre « années » synchronisé */
function prepare(data) {
  const years = yearsOf(data.settings);
  const out = fillYears(data, years);
  if (out.settings?.stats) {
    out.settings.stats = out.settings.stats.map((s) => (s.kind === 'years' ? { ...s, value: years } : s));
  }
  out.years = years;
  return out;
}

export function SiteProvider({ children }) {
  const [state, setState] = useState({ ...prepare(fallback), ready: false, source: 'fallback' });

  useEffect(() => {
    let alive = true;
    getPublic('/home')
      .then((data) => {
        if (alive) setState({ ...prepare(data), ready: true, source: 'api' });
      })
      .catch(() => {
        if (alive) setState((s) => ({ ...s, ready: true, source: 'fallback' }));
      });
    return () => {
      alive = false;
    };
  }, []);

  return <SiteCtx.Provider value={state}>{children}</SiteCtx.Provider>;
}

export const useSite = () => useContext(SiteCtx);

/**
 * Charge un élément détaillé (service, formation, réalisation) par son slug.
 * Repli : l'élément présent dans les données globales / de secours.
 */
export function useDetail(kind, slug) {
  const site = useSite();
  const local = (site[kind] || []).find((x) => x.slug === slug) || fillYears((fallback[kind] || []).find((x) => x.slug === slug), site.years ?? 5);
  const [state, setState] = useState({ item: local || null, others: [], loading: true, missing: false });

  useEffect(() => {
    let alive = true;
    setState((s) => ({ ...s, item: local || null, loading: true, missing: false }));
    getPublic(`/${kind}/${encodeURIComponent(slug)}`)
      .then((data) => alive && setState({ item: fillYears(data.item, site.years ?? 5), others: data.others || [], loading: false, missing: false }))
      .catch((err) => {
        if (!alive) return;
        const list = site[kind] || [];
        setState({
          item: local || null,
          others: list.filter((x) => x.slug !== slug).slice(0, 4),
          loading: false,
          missing: err.status === 404 || !local,
        });
      });
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kind, slug, site.source]);

  return state;
}
