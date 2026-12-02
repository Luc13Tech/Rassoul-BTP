import { API_URL } from '../lib/api.js';

export class AdminError extends Error {
  constructor(status, message, details) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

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
  if (res.status === 401 && !path.startsWith('/auth/login')) listeners.forEach((fn) => fn());
  if (!res.ok) throw new AdminError(res.status, data.error || `Erreur ${res.status}`, data.details);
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
