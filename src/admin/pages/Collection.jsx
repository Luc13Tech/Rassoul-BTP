import { useCallback, useEffect, useState } from 'react';
import Icon from '../../components/Icon.jsx';
import { cdn } from '../../lib/media.js';
import { Link, useRouter } from '../../lib/router.jsx';
import { get, post, put, patch, del, errorText } from '../api.js';
import { COLLECTIONS } from '../schemas.js';
import { ADMIN_BASE } from '../config.js';
import { FormFields, LangTabs } from '../fields.jsx';
import { PageHead, Badge, Empty, Spinner, useToast, useConfirm, useDirty } from '../kit.jsx';

/** Prépare un document de l'API pour le formulaire (catégorie peuplée → identifiant) */
function toForm(doc) {
  const out = { ...doc };
  if (out.category && typeof out.category === 'object') out.category = out.category._id;
  return out;
}

/** Retire les champs techniques avant l'envoi */
function toPayload(doc) {
  const { _id, __v, createdAt, updatedAt, order, ...rest } = doc;
  if (rest.slug === '') delete rest.slug;
  if ('category' in rest && !rest.category) rest.category = null;
  return rest;
}

export default function Collection({ kind, id }) {
  const cfg = COLLECTIONS[kind];
  if (!cfg) return <Empty>Section inconnue.</Empty>;
  return id ? <Editor key={`${kind}-${id}`} cfg={cfg} kind={kind} id={id} /> : <List key={kind} cfg={cfg} kind={kind} />;
}

/* ─── Liste ─────────────────────────────────────────────── */
function List({ cfg, kind }) {
  const toast = useToast();
  const confirm = useConfirm();
  const [items, setItems] = useState(null);
  const [q, setQ] = useState('');
  const [orderDirty, setOrderDirty] = useState(false);

  const load = useCallback(() => {
    get(cfg.endpoint)
      .then((d) => setItems(d.items))
      .catch((err) => {
        toast(errorText(err), 'error');
        setItems([]);
      });
  }, [cfg.endpoint, toast]);

  useEffect(load, [load]);

  const move = (i, d) => {
    const j = i + d;
    if (j < 0 || j >= items.length) return;
    const next = [...items];
    [next[i], next[j]] = [next[j], next[i]];
    setItems(next);
    setOrderDirty(true);
  };

  const saveOrder = async () => {
    try {
      await patch(`${cfg.endpoint}/reorder`, { ids: items.map((x) => x._id) });
      setOrderDirty(false);
      toast('Ordre enregistré');
    } catch (err) {
      toast(errorText(err), 'error');
    }
  };

  const toggleActive = async (item) => {
    try {
      const { item: saved } = await put(`${cfg.endpoint}/${item._id}`, { active: !item.active });
      setItems((l) => l.map((x) => (x._id === item._id ? { ...x, active: saved.active } : x)));
      toast(saved.active ? 'Rendu visible sur le site' : 'Masqué du site');
    } catch (err) {
      toast(errorText(err), 'error');
    }
  };

  const remove = async (item) => {
    const ok = await confirm({
      title: `Supprimer ce ${cfg.singular} ?`,
      message: `« ${cfg.label(item) || 'Sans titre'} » sera supprimé définitivement. Pour le retirer temporairement du site, utilisez plutôt « Masquer ».`,
      confirmLabel: 'Supprimer',
      danger: true,
    });
    if (!ok) return;
    try {
      await del(`${cfg.endpoint}/${item._id}`);
      setItems((l) => l.filter((x) => x._id !== item._id));
      toast('Supprimé');
    } catch (err) {
      toast(errorText(err), 'error');
    }
  };

  const shown = (items || []).filter((x) => !q || `${cfg.label(x)} ${cfg.sub?.(x) || ''}`.toLowerCase().includes(q.toLowerCase()));

  return (
    <>
      <PageHead
        title={cfg.title}
        subtitle={items ? `${items.length} élément${items.length > 1 ? 's' : ''} · l’ordre de la liste est celui du site` : ''}
        actions={
          <Link to={`${ADMIN_BASE}/${kind}/nouveau`} className="a-btn a-btn--primary">
            <Icon name="plus" size={18} /> Ajouter
          </Link>
        }
      />
      {orderDirty && (
        <div className="a-notice">
          <span>L’ordre a changé.</span>
          <button type="button" className="a-btn a-btn--primary a-btn--sm" onClick={saveOrder}>
            Enregistrer l’ordre
          </button>
        </div>
      )}
      {items && items.length > 6 && (
        <input className="a-search" type="search" placeholder="Rechercher…" value={q} onChange={(e) => setQ(e.target.value)} />
      )}
      {!items ? (
        <Spinner />
      ) : !items.length ? (
        <Empty icon={cfg.icon}>Aucun élément pour le moment.</Empty>
      ) : (
        <ul className="a-rows">
          {shown.map((item) => {
            const i = items.indexOf(item);
            const thumb = cfg.thumb?.(item);
            return (
              <li key={item._id} className={`a-row ${item.active === false ? 'is-hidden' : ''}`}>
                {!q && (
                  <div className="a-row__order">
                    <button type="button" onClick={() => move(i, -1)} disabled={i === 0} aria-label="Monter">
                      <Icon name="chevron-down" size={16} className="flip" />
                    </button>
                    <button type="button" onClick={() => move(i, 1)} disabled={i === items.length - 1} aria-label="Descendre">
                      <Icon name="chevron-down" size={16} />
                    </button>
                  </div>
                )}
                {cfg.thumb && (
                  <div className="a-row__thumb">
                    {thumb?.url ? <img src={cdn(thumb.url, { width: 160 })} alt="" loading="lazy" /> : <Icon name={item.icon || cfg.icon} size={22} />}
                  </div>
                )}
                <Link to={`${ADMIN_BASE}/${kind}/${item._id}`} className="a-row__main">
                  <strong>{cfg.label(item) || 'Sans titre'}</strong>
                  {cfg.sub?.(item) && <span>{cfg.sub(item)}</span>}
                </Link>
                <div className="a-row__meta">
                  {cfg.tag?.(item) && <Badge>{cfg.tag(item)}</Badge>}
                  {item.active === false && <Badge tone="muted">Masqué</Badge>}
                  {!item.title?.en && item.title && <Badge tone="warn">EN à compléter</Badge>}
                </div>
                <div className="a-row__actions">
                  <button type="button" className="a-icon-btn" onClick={() => toggleActive(item)} title={item.active === false ? 'Masqué — cliquer pour afficher' : 'Visible — cliquer pour masquer'}>
                    <Icon name={item.active === false ? 'eye-off' : 'eye'} size={18} />
                  </button>
                  <Link to={`${ADMIN_BASE}/${kind}/${item._id}`} className="a-icon-btn" title="Modifier">
                    <Icon name="pencil-ruler" size={18} />
                  </Link>
                  <button type="button" className="a-icon-btn a-icon-btn--danger" onClick={() => remove(item)} title="Supprimer">
                    <Icon name="trash" size={18} />
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}

/* ─── Formulaire d'édition ──────────────────────────────── */
function Editor({ cfg, kind, id }) {
  const isNew = id === 'nouveau';
  const toast = useToast();
  const { navigate } = useRouter();
  const [doc, setDoc] = useState(isNew ? cfg.blank() : null);
  const [lang, setLang] = useState('fr');
  const [saving, setSaving] = useState(false);
  const [context, setContext] = useState({});
  const [dirty, resetDirty] = useDirty(doc, doc);

  useEffect(() => {
    if (!isNew) {
      get(`${cfg.endpoint}/${id}`)
        .then((d) => {
          const f = toForm(d.item);
          resetDirty(f);
          setDoc(f);
        })
        .catch((err) => toast(errorText(err), 'error'));
    } else {
      resetDirty(doc);
    }
    if (cfg.needsCategories) get('/admin/categories').then((d) => setContext({ categories: d.items })).catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  // Prévient la perte de modifications non enregistrées
  useEffect(() => {
    const onLeave = (e) => {
      if (dirty) {
        e.preventDefault();
        e.returnValue = '';
      }
    };
    window.addEventListener('beforeunload', onLeave);
    return () => window.removeEventListener('beforeunload', onLeave);
  }, [dirty]);

  const save = async (e) => {
    e?.preventDefault();
    setSaving(true);
    try {
      const payload = toPayload(doc);
      const { item } = isNew ? await post(cfg.endpoint, payload) : await put(`${cfg.endpoint}/${id}`, payload);
      const f = toForm(item);
      resetDirty(f);
      setDoc(f);
      toast(isNew ? 'Créé avec succès' : 'Modifications enregistrées');
      if (isNew) navigate(`${ADMIN_BASE}/${kind}/${item._id}`, { replace: true });
    } catch (err) {
      toast(errorText(err), 'error');
    } finally {
      setSaving(false);
    }
  };

  if (!doc) return <Spinner />;
  const name = cfg.label(doc) || `Nouveau ${cfg.singular}`;

  return (
    <form onSubmit={save} noValidate className="a-editor">
      <PageHead
        title={name}
        subtitle={
          <Link to={`${ADMIN_BASE}/${kind}`} className="a-back">
            <Icon name="arrow-left" size={14} /> {cfg.title}
          </Link>
        }
        actions={
          !isNew &&
          cfg.publicPath &&
          doc.slug !== undefined && (
            <a className="a-btn a-btn--ghost" href={cfg.publicPath(doc)} target="_blank" rel="noopener noreferrer">
              <Icon name="arrow-up-right" size={16} /> Voir sur le site
            </a>
          )
        }
      />
      <div className="a-card">
        <LangTabs lang={lang} onChange={setLang} />
        <FormFields fields={cfg.fields} value={doc} onChange={setDoc} lang={lang} context={context} />
      </div>
      <div className={`a-savebar ${dirty || isNew ? 'is-dirty' : ''}`}>
        <span>{dirty ? 'Modifications non enregistrées' : 'Tout est enregistré'}</span>
        <button type="submit" className="a-btn a-btn--primary" disabled={saving || (!dirty && !isNew)}>
          <Icon name="check" size={18} /> {saving ? 'Enregistrement…' : isNew ? 'Créer' : 'Enregistrer'}
        </button>
      </div>
    </form>
  );
}
