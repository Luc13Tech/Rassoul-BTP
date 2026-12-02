import { API_URL } from '../lib/api.js';

export class AdminError extends Error {
  constructor(status, message, details) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

/* ─── Jeton de session (secours si le cookie n'est pas transmis) ─── */
const TOKEN_KEY = 'rbtp-admin-token';
let token = '';
try {
  token = sessionStorage.getItem(TOKEN_KEY) || '';
} catch {
  /* stockage indisponible */
}
export function setToken(t) {
  token = t || '';
  try {
    if (token) sessionStorage.setItem(TOKEN_KEY, token);
    else sessionStorage.removeItem(TOKEN_KEY);
  } catch {
    /* stockage indisponible */
  }
}

export const authHeaders = () => ({ 'X-Requested-With': 'XMLHttpRequest', ...(token ? { Authorization: `Bearer ${token}` } : {}) });

/** Écouteurs prévenus quand la session expire (401) */
const listeners = new Set();
export const onUnauthorized = (fn) => {
  listeners.add(fn);
  return () => listeners.delete(fn);
};

/**
 * Appel à l'API d'administration : cookie de session + en-tête anti-CSRF.
 * Les chemins commencent par /auth/… ou /admin/…
 */
export async function api(path, { method = 'GET', body, signal } = {}) {
  let res;
  try {
    res = await fetch(`${API_URL}/api${path}`, {
      method,
      credentials: 'include',
      headers: {
        'X-Requested-With': 'XMLHttpRequest',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal,
    });
  } catch (err) {
    if (err.name === 'AbortError') throw err;
    throw new AdminError(0, 'Serveur injoignable. Il se réveille peut-être (jusqu’à une minute) : réessayez.');
  }
  const data = await res.json().catch(() => ({}));
  if (data.token) setToken(data.token);
  if (res.status === 401 && !path.startsWith('/auth/login')) {
    setToken('');
    listeners.forEach((fn) => fn());
  }
  if (!res.ok) {
    const waking = [502, 503, 504].includes(res.status);
    const msg = waking
      ? 'Le serveur est en train de se réveiller (jusqu’à une minute). Réessayez dans un instant.'
      : data.error || `Erreur ${res.status}`;
    throw new AdminError(res.status, `${msg} [${res.status}]`, data.details);
  }
  return data;
}

export const get = (p, o) => api(p, o);
export const post = (p, body) => api(p, { method: 'POST', body: body ?? {} });
export const put = (p, body) => api(p, { method: 'PUT', body });
export const patch = (p, body) => api(p, { method: 'PATCH', body });
export const del = (p) => api(p, { method: 'DELETE' });

/** Message lisible pour une erreur, détails de validation compris */
export function errorText(err) {
  if (!err) return '';
  const details = Array.isArray(err.details)
    ? err.details.map((d) => (typeof d === 'string' ? d : `${d.path ? `${d.path} : ` : ''}${d.message}`)).join(' · ')
    : '';
  return details ? `${err.message} ${details}` : err.message;
}
