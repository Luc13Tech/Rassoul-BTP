import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import Icon from '../components/Icon.jsx';

/* ─── Chemins « a.b.c » ─────────────────────────────────── */
export function getPath(obj, path) {
  return path.split('.').reduce((o, k) => (o == null ? undefined : o[k]), obj);
}

export function setPath(obj, path, value) {
  const keys = path.split('.');
  const out = Array.isArray(obj) ? [...obj] : { ...(obj || {}) };
  let cur = out;
  keys.forEach((k, i) => {
    if (i === keys.length - 1) cur[k] = value;
    else {
      cur[k] = Array.isArray(cur[k]) ? [...cur[k]] : { ...(cur[k] || {}) };
      cur = cur[k];
    }
  });
  return out;
}

/* ─── Notifications ─────────────────────────────────────── */
const ToastCtx = createContext(() => {});
export const useToast = () => useContext(ToastCtx);

export function ToastProvider({ children }) {
  const [items, setItems] = useState([]);
  const push = useCallback((text, type = 'success') => {
    const id = Math.random().toString(36).slice(2);
    setItems((l) => [...l, { id, text, type }]);
    setTimeout(() => setItems((l) => l.filter((t) => t.id !== id)), type === 'error' ? 7000 : 3500);
  }, []);
  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div className="toasts" role="status" aria-live="polite">
        {items.map((t) => (
          <div key={t.id} className={`toast toast--${t.type}`}>
            <Icon name={t.type === 'error' ? 'close' : 'check'} size={18} />
            <span>{t.text}</span>
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}

/* ─── Fenêtre modale & confirmation ─────────────────────── */
export function Modal({ title, onClose, children, wide = false, footer }) {
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose?.();
    window.addEventListener('keydown', onKey);
    document.body.classList.add('menu-open');
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.classList.remove('menu-open');
    };
  }, [onClose]);
  return (
    <div className="a-modal" role="dialog" aria-modal="true" aria-label={title} onMouseDown={(e) => e.target === e.currentTarget && onClose?.()}>
      <div className={`a-modal__box ${wide ? 'a-modal__box--wide' : ''}`}>
        <header className="a-modal__head">
          <h2>{title}</h2>
          <button type="button" className="a-icon-btn" onClick={onClose} aria-label="Fermer">
            <Icon name="close" size={20} />
          </button>
        </header>
        <div className="a-modal__body">{children}</div>
        {footer && <footer className="a-modal__foot">{footer}</footer>}
      </div>
    </div>
  );
}

const ConfirmCtx = createContext(() => Promise.resolve(false));
export const useConfirm = () => useContext(ConfirmCtx);

export function ConfirmProvider({ children }) {
  const [state, setState] = useState(null);
  const confirm = useCallback(
    (opts) =>
      new Promise((resolve) => {
        setState({ ...opts, resolve });
      }),
    []
  );
  const close = (v) => {
    state?.resolve(v);
    setState(null);
  };
  return (
    <ConfirmCtx.Provider value={confirm}>
      {children}
      {state && (
        <Modal
          title={state.title || 'Confirmer'}
          onClose={() => close(false)}
          footer={
            <>
              <button type="button" className="a-btn a-btn--ghost" onClick={() => close(false)}>
                Annuler
              </button>
              <button type="button" className={`a-btn ${state.danger ? 'a-btn--danger' : 'a-btn--primary'}`} onClick={() => close(true)}>
                {state.confirmLabel || 'Confirmer'}
              </button>
            </>
          }
        >
          <p className="a-confirm-text">{state.message}</p>
          {state.list?.length > 0 && (
            <ul className="a-confirm-list">
              {state.list.map((l) => (
                <li key={l}>{l}</li>
              ))}
            </ul>
          )}
        </Modal>
      )}
    </ConfirmCtx.Provider>
  );
}

/* ─── Petits éléments ───────────────────────────────────── */
export function PageHead({ title, subtitle, actions }) {
  return (
    <div className="a-page-head">
      <div>
        <h1>{title}</h1>
        {subtitle && <p>{subtitle}</p>}
      </div>
      {actions && <div className="a-page-head__actions">{actions}</div>}
    </div>
  );
}

export function Badge({ tone = 'neutral', children }) {
  return <span className={`a-badge a-badge--${tone}`}>{children}</span>;
}

export function Empty({ icon = 'file-text', children }) {
  return (
    <div className="a-empty">
      <Icon name={icon} size={34} strokeWidth={1.3} />
      <p>{children}</p>
    </div>
  );
}

export function Spinner({ label = 'Chargement…' }) {
  return (
    <div className="a-spinner" role="status">
      <span className="a-spinner__dot" />
      {label}
    </div>
  );
}

export function Pagination({ page, pages, onPage }) {
  if (!pages || pages <= 1) return null;
  return (
    <div className="a-pagination">
      <button type="button" className="a-btn a-btn--ghost a-btn--sm" disabled={page <= 1} onClick={() => onPage(page - 1)}>
        <Icon name="arrow-left" size={16} /> Précédent
      </button>
      <span>
        Page {page} / {pages}
      </span>
      <button type="button" className="a-btn a-btn--ghost a-btn--sm" disabled={page >= pages} onClick={() => onPage(page + 1)}>
        Suivant <Icon name="arrow-right" size={16} />
      </button>
    </div>
  );
}

/** Garde en mémoire la dernière valeur (pour comparer « modifié ou non ») */
export function useDirty(value, initial) {
  const ref = useRef(JSON.stringify(initial));
  const dirty = JSON.stringify(value) !== ref.current;
  const reset = (v) => {
    ref.current = JSON.stringify(v);
  };
  return [dirty, reset];
}

export const fmtDateTime = (d) =>
  d
    ? new Intl.DateTimeFormat('fr-FR', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }).format(new Date(d))
    : '';

export const fmtMoney = (n) => `${new Intl.NumberFormat('fr-FR').format(Math.round(Number(n) || 0))} FCFA`;
