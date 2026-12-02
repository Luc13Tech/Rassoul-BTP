import { createContext, useContext, useEffect, useState } from 'react';
import { getPublic } from './api.js';
import fallback from '../data/fallback.json';

/**
 * Données globales du site : chargées en une requête depuis l'API.
 * Si l'API est injoignable, la copie de secours intégrée prend le relais
 * pour que le site reste toujours consultable.
 */
const SiteCtx = createContext(null);

export function SiteProvider({ children }) {
  const [state, setState] = useState({ ...fallback, ready: false, source: 'fallback' });

  useEffect(() => {
    let alive = true;
    getPublic('/home')
      .then((data) => {
        if (alive) setState({ ...data, ready: true, source: 'api' });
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
  const local = (site[kind] || []).find((x) => x.slug === slug) || (fallback[kind] || []).find((x) => x.slug === slug);
  const [state, setState] = useState({ item: local || null, others: [], loading: true, missing: false });

  useEffect(() => {
    let alive = true;
    setState((s) => ({ ...s, item: local || null, loading: true, missing: false }));
    getPublic(`/${kind}/${encodeURIComponent(slug)}`)
      .then((data) => alive && setState({ item: data.item, others: data.others || [], loading: false, missing: false }))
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
