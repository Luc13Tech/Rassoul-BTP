import { useEffect, useRef, useState } from 'react';
import Icon from '../components/Icon.jsx';
import { ICON_NAMES } from '../components/Icon.jsx';
import { cdn } from '../lib/media.js';
import { get, errorText } from './api.js';
import { uploadFile } from './upload.js';
import { getPath, setPath, Modal, useToast, Spinner, Empty } from './kit.jsx';

const EMPTY_I18N = { fr: '', en: '' };

/**
 * Formulaire décrit par une liste de champs :
 * { key: 'company.phone', type: 'text'|'textarea'|'i18n'|'number'|'toggle'|'select'|'color'|'media'|'gallery'|'i18nList'|'stats'|'icon'|'heading',
 *   label, hint, required, rows, options, accept, folder, full }
 * Les champs bilingues suivent l'onglet de langue choisi en haut du formulaire.
 */
export function FormFields({ fields, value, onChange, lang, context = {} }) {
  const set = (key) => (v) => onChange(setPath(value, key, v));
  return (
    <div className="a-form-grid">
      {fields.map((f, i) => {
        if (f.type === 'heading') {
          return (
            <h3 key={`h${i}`} className="a-form-heading">
              {f.label}
              {f.hint && <small>{f.hint}</small>}
            </h3>
          );
        }
        const v = getPath(value, f.key);
        return (
          <div key={f.key} className={`a-field ${f.full || ['i18n', 'textarea', 'media', 'gallery', 'i18nList', 'stats', 'paymentMethods'].includes(f.type) ? 'a-field--full' : ''}`}>
            <FieldControl field={f} value={v} onChange={set(f.key)} lang={lang} context={context} />
          </div>
        );
      })}
    </div>
  );
}

function Label({ field, lang, children }) {
  return (
    <span className="a-label">
      {field.label}
      {field.required && <span className="a-req"> *</span>}
      {field.type === 'i18n' || field.type === 'i18nList' ? <span className={`a-lang-tag a-lang-tag--${lang}`}>{lang.toUpperCase()}</span> : null}
      {children}
    </span>
  );
}

function FieldControl({ field, value, onChange, lang, context }) {
  const f = field;
  switch (f.type) {
    case 'i18n': {
      const v = value || EMPTY_I18N;
      const other = lang === 'fr' ? 'en' : 'fr';
      const Tag = f.multiline ? 'textarea' : 'input';
      return (
        <label className="a-control">
          <Label field={f} lang={lang}>
            {!v[lang] && v[other] ? <span className="a-missing">traduction manquante</span> : null}
          </Label>
          <Tag
            value={v[lang] || ''}
            rows={f.multiline ? f.rows || 4 : undefined}
            placeholder={lang === 'en' && v.fr ? `FR : ${v.fr.slice(0, 120)}` : f.placeholder || ''}
            onChange={(e) => onChange({ ...EMPTY_I18N, ...v, [lang]: e.target.value })}
            maxLength={f.max || (f.multiline ? 8000 : 400)}
          />
          {f.hint && <span className="a-hint">{f.hint}</span>}
        </label>
      );
    }
    case 'textarea':
      return (
        <label className="a-control">
          <Label field={f} lang={lang} />
          <textarea value={value ?? ''} rows={f.rows || 4} onChange={(e) => onChange(e.target.value)} maxLength={f.max || 4000} />
          {f.hint && <span className="a-hint">{f.hint}</span>}
        </label>
      );
    case 'number':
      return (
        <label className="a-control">
          <Label field={f} lang={lang} />
          <input
            type="number"
            inputMode="decimal"
            value={value ?? ''}
            min={f.min}
            max={f.max}
            step={f.step || 'any'}
            onChange={(e) => onChange(e.target.value === '' ? 0 : Number(e.target.value))}
          />
          {f.hint && <span className="a-hint">{f.hint}</span>}
        </label>
      );
    case 'toggle':
      return (
        <label className="a-toggle">
          <input type="checkbox" checked={Boolean(value)} onChange={(e) => onChange(e.target.checked)} />
          <span className="a-toggle__track" aria-hidden="true" />
          <span>
            <strong>{f.label}</strong>
            {f.hint && <small>{f.hint}</small>}
          </span>
        </label>
      );
    case 'select': {
      const options = typeof f.options === 'function' ? f.options(context) : f.options;
      return (
        <label className="a-control">
          <Label field={f} lang={lang} />
          <select value={value ?? ''} onChange={(e) => onChange(f.nullable && e.target.value === '' ? null : e.target.value)}>
            {f.nullable && <option value="">— Aucune —</option>}
            {options.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
          {f.hint && <span className="a-hint">{f.hint}</span>}
        </label>
      );
    }
    case 'color':
      return (
        <label className="a-control">
          <Label field={f} lang={lang} />
          <div className="a-color">
            <input type="color" value={value || '#e8701a'} onChange={(e) => onChange(e.target.value)} />
            <input value={value || ''} onChange={(e) => onChange(e.target.value)} maxLength={7} />
          </div>
        </label>
      );
    case 'icon':
      return <IconPicker field={f} value={value} onChange={onChange} />;
    case 'media':
      return <MediaField field={f} value={value} onChange={onChange} />;
    case 'gallery':
      return <GalleryField field={f} value={value} onChange={onChange} />;
    case 'i18nList':
      return <I18nList field={f} value={value} onChange={onChange} lang={lang} />;
    case 'stats':
      return <StatsField field={f} value={value} onChange={onChange} lang={lang} />;
    case 'paymentMethods':
      return <PaymentMethodsField field={f} value={value} onChange={onChange} />;
    default:
      return (
        <label className="a-control">
          <Label field={f} lang={lang} />
          <input
            type={f.type === 'email' ? 'email' : f.type === 'url' ? 'url' : f.type === 'tel' ? 'tel' : 'text'}
            value={value ?? ''}
            placeholder={f.placeholder || ''}
            onChange={(e) => onChange(e.target.value)}
            maxLength={f.max || 400}
          />
          {f.hint && <span className="a-hint">{f.hint}</span>}
        </label>
      );
  }
}

/* ─── Onglets de langue ─────────────────────────────────── */
export function LangTabs({ lang, onChange }) {
  return (
    <div className="a-lang-tabs" role="tablist" aria-label="Langue du contenu">
      {[
        ['fr', 'Français'],
        ['en', 'English'],
      ].map(([k, l]) => (
        <button key={k} type="button" role="tab" aria-selected={lang === k} className={lang === k ? 'is-on' : ''} onClick={() => onChange(k)}>
          {l}
        </button>
      ))}
    </div>
  );
}

/* ─── Choix d'icône ─────────────────────────────────────── */
const SERVICE_ICONS = ['hard-hat', 'home', 'truck-pickup', 'pencil-ruler', 'layer-group', 'wrench', 'bolt', 'tools', 'pallet', 'road', 'map-marked-alt', 'warehouse', 'building', 'users', 'award', 'graduation', 'sun', 'laptop', 'file-text', 'globe', 'calendar', 'clock'];

function IconPicker({ field, value, onChange }) {
  const list = SERVICE_ICONS.filter((n) => ICON_NAMES.includes(n));
  return (
    <div className="a-control">
      <span className="a-label">{field.label}</span>
      <div className="a-icons">
        {list.map((n) => (
          <button key={n} type="button" className={value === n ? 'is-on' : ''} onClick={() => onChange(n)} title={n} aria-label={n}>
            <Icon name={n} size={22} />
          </button>
        ))}
      </div>
    </div>
  );
}

/* ─── Médias ────────────────────────────────────────────── */
function Thumb({ media, size = 'md' }) {
  if (!media?.url) return null;
  if (media.resourceType === 'video') {
    return <video className={`a-thumb a-thumb--${size}`} src={cdn(media.url, { video: true })} muted playsInline preload="metadata" />;
  }
  return <img className={`a-thumb a-thumb--${size}`} src={cdn(media.url, { width: 480 })} alt="" loading="lazy" />;
}

function useUploader(folder) {
  const toast = useToast();
  const [progress, setProgress] = useState(null);
  const run = async (files) => {
    const out = [];
    for (const [i, file] of files.entries()) {
      try {
        setProgress({ i: i + 1, n: files.length, pct: 0, name: file.name });
        // eslint-disable-next-line no-await-in-loop
        const m = await uploadFile(file, { folder, onProgress: (pct) => setProgress({ i: i + 1, n: files.length, pct, name: file.name }) });
        out.push(m);
      } catch (err) {
        toast(errorText(err), 'error');
      }
    }
    setProgress(null);
    if (out.length) toast(out.length > 1 ? `${out.length} fichiers envoyés` : 'Fichier envoyé');
    return out;
  };
  return [progress, run];
}

function ProgressBar({ progress }) {
  if (!progress) return null;
  return (
    <div className="a-progress">
      <span>
        Envoi {progress.n > 1 ? `${progress.i}/${progress.n} ` : ''}— {progress.name} ({progress.pct} %)
      </span>
      <span className="a-progress__bar">
        <span style={{ width: `${progress.pct}%` }} />
      </span>
    </div>
  );
}

const acceptFor = (a) => (a === 'video' ? 'video/mp4,video/webm,video/quicktime' : a === 'any' ? 'image/*,video/*' : 'image/*');

function MediaField({ field, value, onChange }) {
  const input = useRef(null);
  const [picker, setPicker] = useState(false);
  const [progress, run] = useUploader(field.folder);
  const onFiles = async (e) => {
    const files = [...(e.target.files || [])];
    e.target.value = '';
    if (!files.length) return;
    const [m] = await run(files.slice(0, 1));
    if (m) onChange({ ...m, alt: value?.alt || EMPTY_I18N });
  };
  return (
    <div className="a-control">
      <span className="a-label">{field.label}</span>
      <div className="a-media">
        <div className="a-media__preview">{value?.url ? <Thumb media={value} size="lg" /> : <Icon name={field.accept === 'video' ? 'play' : 'image'} size={30} strokeWidth={1.2} />}</div>
        <div className="a-media__side">
          {value?.url && <span className="a-media__url">{value.url.split('/').pop()}</span>}
          <div className="a-media__btns">
            <button type="button" className="a-btn a-btn--primary a-btn--sm" onClick={() => input.current?.click()} disabled={Boolean(progress)}>
              <Icon name="download" size={16} /> {value?.url ? 'Remplacer' : 'Envoyer un fichier'}
            </button>
            <button type="button" className="a-btn a-btn--ghost a-btn--sm" onClick={() => setPicker(true)}>
              <Icon name="image" size={16} /> Médiathèque
            </button>
            {value?.url && (
              <button type="button" className="a-btn a-btn--ghost a-btn--sm" onClick={() => onChange({ url: '', publicId: '', resourceType: field.accept === 'video' ? 'video' : 'image' })}>
                <Icon name="trash" size={16} /> Retirer
              </button>
            )}
          </div>
          {field.hint && <span className="a-hint">{field.hint}</span>}
          <ProgressBar progress={progress} />
        </div>
      </div>
      <input ref={input} type="file" hidden accept={acceptFor(field.accept)} onChange={onFiles} />
      {picker && (
        <MediaPicker
          type={field.accept === 'video' ? 'video' : field.accept === 'any' ? '' : 'image'}
          onClose={() => setPicker(false)}
          onPick={(items) => {
            const m = items[0];
            if (m) onChange({ url: m.url, publicId: m.publicId, resourceType: m.resourceType, width: m.width, height: m.height, alt: value?.alt || EMPTY_I18N });
            setPicker(false);
          }}
        />
      )}
    </div>
  );
}

function GalleryField({ field, value, onChange }) {
  const list = Array.isArray(value) ? value : [];
  const input = useRef(null);
  const [picker, setPicker] = useState(false);
  const [progress, run] = useUploader(field.folder);
  const move = (i, d) => {
    const j = i + d;
    if (j < 0 || j >= list.length) return;
    const next = [...list];
    [next[i], next[j]] = [next[j], next[i]];
    onChange(next);
  };
  const onFiles = async (e) => {
    const files = [...(e.target.files || [])];
    e.target.value = '';
    if (!files.length) return;
    const added = await run(files);
    if (added.length) onChange([...list, ...added.map((m) => ({ ...m, alt: EMPTY_I18N }))]);
  };
  return (
    <div className="a-control">
      <span className="a-label">
        {field.label} <small className="a-count">{list.length}</small>
      </span>
      {list.length > 0 && (
        <div className="a-gallery">
          {list.map((m, i) => (
            <div key={`${m.url}-${i}`} className="a-gallery__item">
              <Thumb media={m} />
              {m.resourceType === 'video' && <span className="a-gallery__badge">Vidéo</span>}
              <div className="a-gallery__tools">
                <button type="button" onClick={() => move(i, -1)} disabled={i === 0} aria-label="Avancer">
                  <Icon name="arrow-left" size={14} />
                </button>
                <button type="button" onClick={() => move(i, 1)} disabled={i === list.length - 1} aria-label="Reculer">
                  <Icon name="arrow-right" size={14} />
                </button>
                <button type="button" onClick={() => onChange(list.filter((_, k) => k !== i))} aria-label="Retirer">
                  <Icon name="trash" size={14} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
      <div className="a-media__btns">
        <button type="button" className="a-btn a-btn--primary a-btn--sm" onClick={() => input.current?.click()} disabled={Boolean(progress)}>
          <Icon name="plus" size={16} /> Ajouter photos / vidéos
        </button>
        <button type="button" className="a-btn a-btn--ghost a-btn--sm" onClick={() => setPicker(true)}>
          <Icon name="image" size={16} /> Médiathèque
        </button>
      </div>
      {field.hint && <span className="a-hint">{field.hint}</span>}
      <ProgressBar progress={progress} />
      <input ref={input} type="file" hidden multiple accept="image/*,video/*" onChange={onFiles} />
      {picker && (
        <MediaPicker
          multiple
          type=""
          onClose={() => setPicker(false)}
          onPick={(items) => {
            onChange([...list, ...items.map((m) => ({ url: m.url, publicId: m.publicId, resourceType: m.resourceType, width: m.width, height: m.height, alt: EMPTY_I18N }))]);
            setPicker(false);
          }}
        />
      )}
    </div>
  );
}

/** Sélection dans la médiathèque */
export function MediaPicker({ type = '', multiple = false, onPick, onClose }) {
  const [state, setState] = useState({ items: [], loading: true, page: 1, pages: 1 });
  const [selected, setSelected] = useState([]);
  const toast = useToast();
  useEffect(() => {
    let alive = true;
    get(`/admin/media?page=${state.page}${type ? `&type=${type}` : ''}`)
      .then((d) => alive && setState((s) => ({ ...s, items: d.items, pages: d.pages, loading: false })))
      .catch((err) => {
        toast(errorText(err), 'error');
        if (alive) setState((s) => ({ ...s, loading: false }));
      });
    return () => {
      alive = false;
    };
  }, [state.page, type, toast]);
  const toggle = (m) => {
    if (!multiple) return onPick([m]);
    setSelected((s) => (s.some((x) => x._id === m._id) ? s.filter((x) => x._id !== m._id) : [...s, m]));
    return undefined;
  };
  return (
    <Modal
      title="Médiathèque"
      wide
      onClose={onClose}
      footer={
        multiple ? (
          <button type="button" className="a-btn a-btn--primary" disabled={!selected.length} onClick={() => onPick(selected)}>
            Ajouter {selected.length || ''} élément{selected.length > 1 ? 's' : ''}
          </button>
        ) : null
      }
    >
      {state.loading ? (
        <Spinner />
      ) : state.items.length ? (
        <div className="a-picker">
          {state.items.map((m) => (
            <button type="button" key={m._id} className={`a-picker__item ${selected.some((x) => x._id === m._id) ? 'is-on' : ''}`} onClick={() => toggle(m)}>
              <Thumb media={m} />
              {m.resourceType === 'video' && <span className="a-gallery__badge">Vidéo</span>}
            </button>
          ))}
        </div>
      ) : (
        <Empty icon="image">La médiathèque est vide : envoyez d’abord un fichier.</Empty>
      )}
      {state.pages > 1 && (
        <div className="a-pagination">
          <button type="button" className="a-btn a-btn--ghost a-btn--sm" disabled={state.page <= 1} onClick={() => setState((s) => ({ ...s, page: s.page - 1, loading: true }))}>
            Précédent
          </button>
          <span>
            {state.page} / {state.pages}
          </span>
          <button type="button" className="a-btn a-btn--ghost a-btn--sm" disabled={state.page >= state.pages} onClick={() => setState((s) => ({ ...s, page: s.page + 1, loading: true }))}>
            Suivant
          </button>
        </div>
      )}
    </Modal>
  );
}

/* ─── Listes bilingues (programme, prestations…) ────────── */
function I18nList({ field, value, onChange, lang }) {
  const list = Array.isArray(value) ? value : [];
  const update = (i, v) => onChange(list.map((x, k) => (k === i ? { ...EMPTY_I18N, ...x, [lang]: v } : x)));
  const move = (i, d) => {
    const j = i + d;
    if (j < 0 || j >= list.length) return;
    const next = [...list];
    [next[i], next[j]] = [next[j], next[i]];
    onChange(next);
  };
  return (
    <div className="a-control">
      <Label field={field} lang={lang} />
      <ol className="a-list">
        {list.map((item, i) => (
          <li key={i}>
            <span className="a-list__num">{i + 1}</span>
            <input
              value={item?.[lang] || ''}
              placeholder={lang === 'en' && item?.fr ? `FR : ${item.fr}` : ''}
              onChange={(e) => update(i, e.target.value)}
              maxLength={300}
            />
            <div className="a-list__tools">
              <button type="button" onClick={() => move(i, -1)} disabled={i === 0} aria-label="Monter">
                <Icon name="arrow-left" size={14} className="rot90" />
              </button>
              <button type="button" onClick={() => move(i, 1)} disabled={i === list.length - 1} aria-label="Descendre">
                <Icon name="arrow-right" size={14} className="rot90" />
              </button>
              <button type="button" onClick={() => onChange(list.filter((_, k) => k !== i))} aria-label="Supprimer">
                <Icon name="trash" size={14} />
              </button>
            </div>
          </li>
        ))}
      </ol>
      <button type="button" className="a-btn a-btn--ghost a-btn--sm" onClick={() => onChange([...list, { ...EMPTY_I18N }])}>
        <Icon name="plus" size={16} /> Ajouter une ligne
      </button>
      {field.hint && <span className="a-hint">{field.hint}</span>}
    </div>
  );
}

/* ─── Chiffres clés ─────────────────────────────────────── */
function StatsField({ field, value, onChange, lang }) {
  const list = Array.isArray(value) ? value : [];
  const upd = (i, patch) => onChange(list.map((x, k) => (k === i ? { ...x, ...patch } : x)));
  return (
    <div className="a-control">
      <span className="a-label">
        {field.label} <span className={`a-lang-tag a-lang-tag--${lang}`}>{lang.toUpperCase()}</span>
      </span>
      <div className="a-stats">
        {list.map((s, i) => (
          <div key={i} className="a-stats__row">
            <label>
              <small>Valeur</small>
              <input
                type="number"
                value={s.kind === 'years' ? '' : s.value ?? 0}
                placeholder={s.kind === 'years' ? 'Auto' : ''}
                disabled={s.kind === 'years'}
                title={s.kind === 'years' ? 'Valeur automatique (Coordonnées → Années d’expérience)' : undefined}
                onChange={(e) => upd(i, { value: Number(e.target.value) || 0 })}
              />
            </label>
            <label>
              <small>Suffixe</small>
              <input value={s.suffix || ''} maxLength={10} onChange={(e) => upd(i, { suffix: e.target.value })} placeholder="+, %…" />
            </label>
            <label className="a-stats__label">
              <small>Libellé ({lang.toUpperCase()})</small>
              <input value={s.label?.[lang] || ''} placeholder={lang === 'en' ? s.label?.fr : ''} onChange={(e) => upd(i, { label: { ...EMPTY_I18N, ...s.label, [lang]: e.target.value } })} />
            </label>
            <label>
              <small>Icône</small>
              <select value={s.icon || 'award'} onChange={(e) => upd(i, { icon: e.target.value })}>
                {['building', 'users', 'award', 'hard-hat', 'graduation', 'sun', 'home', 'calendar'].map((n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </select>
            </label>
            <button type="button" className="a-icon-btn" onClick={() => onChange(list.filter((_, k) => k !== i))} aria-label="Supprimer">
              <Icon name="trash" size={16} />
            </button>
            <label className="a-stats__auto">
              <input type="checkbox" checked={s.kind === 'years'} onChange={(e) => upd(i, { kind: e.target.checked ? 'years' : '' })} />
              <span>Années d’expérience (automatique)</span>
            </label>
          </div>
        ))}
      </div>
      {field.hint && <span className="a-hint">{field.hint}</span>}
      {list.length < 8 && (
        <button type="button" className="a-btn a-btn--ghost a-btn--sm" onClick={() => onChange([...list, { value: 0, suffix: '', label: { ...EMPTY_I18N }, icon: 'award' }])}>
          <Icon name="plus" size={16} /> Ajouter un chiffre
        </button>
      )}
    </div>
  );
}

/* ─── Moyens de paiement (factures) ─────────────────────── */
const PAYMENT_SUGGESTIONS = ['Wave', 'Orange Money', 'Free Money', 'Mobile Money', 'Carte bancaire', 'Virement bancaire', 'Espèces', 'Chèque'];

function PaymentMethodsField({ field, value, onChange }) {
  const list = Array.isArray(value) ? value : [];
  const upd = (i, patch) => onChange(list.map((x, k) => (k === i ? { ...x, ...patch } : x)));
  const move = (i, d) => {
    const j = i + d;
    if (j < 0 || j >= list.length) return;
    const next = [...list];
    [next[i], next[j]] = [next[j], next[i]];
    onChange(next);
  };
  const missing = PAYMENT_SUGGESTIONS.filter((n) => !list.some((m) => m.label?.toLowerCase() === n.toLowerCase()));
  return (
    <div className="a-control">
      <span className="a-label">{field.label}</span>
      <div className="a-pay">
        {list.map((m, i) => (
          <div key={i} className={`a-pay__row ${m.active === false ? 'is-off' : ''}`}>
            <label className="a-toggle a-pay__toggle" title={m.active === false ? 'Masqué sur les factures' : 'Affiché sur les factures'}>
              <input type="checkbox" checked={m.active !== false} onChange={(e) => upd(i, { active: e.target.checked })} />
              <span className="a-toggle__track" aria-hidden="true" />
            </label>
            <label className="a-pay__label">
              <small>Moyen</small>
              <input value={m.label || ''} maxLength={60} onChange={(e) => upd(i, { label: e.target.value })} placeholder="Ex. Wave" />
            </label>
            <label className="a-pay__details">
              <small>Numéro / précisions</small>
              <input value={m.details || ''} maxLength={300} onChange={(e) => upd(i, { details: e.target.value })} placeholder="Ex. +221 77 000 00 00" />
            </label>
            <div className="a-list__tools">
              <button type="button" onClick={() => move(i, -1)} disabled={i === 0} aria-label="Monter">
                <Icon name="chevron-down" size={14} className="flip" />
              </button>
              <button type="button" onClick={() => move(i, 1)} disabled={i === list.length - 1} aria-label="Descendre">
                <Icon name="chevron-down" size={14} />
              </button>
              <button type="button" onClick={() => onChange(list.filter((_, k) => k !== i))} aria-label="Supprimer">
                <Icon name="trash" size={14} />
              </button>
            </div>
          </div>
        ))}
      </div>
      <div className="a-media__btns">
        {list.length < 12 && (
          <button type="button" className="a-btn a-btn--ghost a-btn--sm" onClick={() => onChange([...list, { label: '', details: '', active: true }])}>
            <Icon name="plus" size={16} /> Ajouter un moyen de paiement
          </button>
        )}
        {missing.slice(0, 4).map((n) => (
          <button key={n} type="button" className="a-chip" onClick={() => onChange([...list, { label: n, details: '', active: true }])}>
            + {n}
          </button>
        ))}
      </div>
      {field.hint && <span className="a-hint">{field.hint}</span>}
    </div>
  );
}
