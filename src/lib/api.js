/**
 * En production, l'API est TOUJOURS appelée sur le même domaine que le site (/api/…) :
 * Vercel la relaie vers Render (voir vercel.json). Les cookies de l'administration restent
 * ainsi « premier partie » et aucun CORS n'est nécessaire. Une ancienne variable
 * VITE_API_URL restée dans Vercel est volontairement ignorée.
 * En développement seulement, VITE_API_URL permet de viser une autre API.
 */
export const API_URL = import.meta.env.DEV ? (import.meta.env.VITE_API_URL || '').replace(/\/$/, '') : '';

export class ApiError extends Error {
  constructor(status, message, details) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

const memory = new Map();

async function request(path, { method = 'GET', body, timeout = 10000 } = {}) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeout);
  try {
    const res = await fetch(`${API_URL}${path}`, {
      method,
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined,
      signal: ctrl.signal,
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new ApiError(res.status, data.error || `Erreur ${res.status}`, data.details);
    return data;
  } catch (err) {
    if (err instanceof ApiError) throw err;
    throw new ApiError(0, 'Serveur injoignable.');
  } finally {
    clearTimeout(timer);
  }
}

/** Lecture publique, mise en cache le temps de la visite */
export async function getPublic(path) {
  if (memory.has(path)) return memory.get(path);
  const promise = request(`/api/public${path}`).catch((err) => {
    memory.delete(path);
    throw err;
  });
  memory.set(path, promise);
  return promise;
}

export const postPublic = (path, body) => request(`/api/public${path}`, { method: 'POST', body, timeout: 20000 });
