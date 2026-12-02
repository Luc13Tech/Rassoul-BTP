import { useCallback, useEffect, useRef, useState } from 'react';
import Icon from '../../components/Icon.jsx';
import { cdn } from '../../lib/media.js';
import { get, del, errorText } from '../api.js';
import { uploadFile } from '../upload.js';
import { PageHead, Spinner, Empty, Pagination, useToast, useConfirm, fmtDateTime } from '../kit.jsx';

const size = (b) => (b > 1048576 ? `${(b / 1048576).toFixed(1)} Mo` : `${Math.round((b || 0) / 1024)} Ko`);

export default function MediaLibrary() {
  const toast = useToast();
  const confirm = useConfirm();
  const input = useRef(null);
  const [type, setType] = useState('');
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);
  const [progress, setProgress] = useState(null);

  const load = useCallback(() => {
    get(`/admin/media?page=${page}${type ? `&type=${type}` : ''}`)
      .then(setData)
      .catch((err) => toast(errorText(err), 'error'));
  }, [page, type, toast]);

  useEffect(load, [load]);

  const onFiles = async (e) => {
    const files = [...(e.target.files || [])];
    e.target.value = '';
    let ok = 0;
    for (const [i, file] of files.entries()) {
      try {
        // eslint-disable-next-line no-await-in-loop
        await uploadFile(file, { folder: 'mediatheque', onProgress: (pct) => setProgress(`${i + 1}/${files.length} — ${file.name} (${pct} %)`) });
        ok++;
      } catch (err) {
        toast(errorText(err), 'error');
      }
    }
    setProgress(null);
    if (ok) {
      toast(`${ok} fichier${ok > 1 ? 's' : ''} envoyé${ok > 1 ? 's' : ''}`);
      setPage(1);
      load();
    }
  };

  const copy = async (url) => {
    try {
      await navigator.clipboard.writeText(url);
      toast('Lien copié');
    } catch {
      toast(url, 'success');
    }
  };

  const remove = async (m) => {
    const ok = await confirm({ title: 'Supprimer ce fichier ?', message: `${m.originalName || m.publicId} sera supprimé de Cloudinary.`, danger: true, confirmLabel: 'Supprimer' });
    if (!ok) return;
    try {
      await del(`/admin/media/${m._id}`);
      toast('Fichier supprimé');
      load();
    } catch (err) {
      if (err.status === 409 && Array.isArray(err.details)) {
        const force = await confirm({
          title: 'Fichier encore utilisé',
          message: 'Ce fichier est affiché sur le site aux endroits suivants. Le supprimer laissera un emplacement vide.',
          list: err.details,
          danger: true,
          confirmLabel: 'Supprimer quand même',
        });
        if (force) {
          try {
            await del(`/admin/media/${m._id}?force=true`);
            toast('Fichier supprimé');
            load();
          } catch (e2) {
            toast(errorText(e2), 'error');
          }
        }
      } else toast(errorText(err), 'error');
    }
  };

  return (
    <>
      <PageHead
        title="Médiathèque"
        subtitle="Photos et vidéos hébergées sur Cloudinary. Un fichier utilisé sur le site est protégé contre la suppression accidentelle."
        actions={
          <button type="button" className="a-btn a-btn--primary" onClick={() => input.current?.click()} disabled={Boolean(progress)}>
            <Icon name="plus" size={18} /> Envoyer des fichiers
          </button>
        }
      />
      <input ref={input} type="file" hidden multiple accept="image/*,video/*" onChange={onFiles} />
      {progress && <div className="a-notice">Envoi {progress}</div>}
      <div className="a-chips">
        {[['', 'Tout'], ['image', 'Images'], ['video', 'Vidéos']].map(([v, l]) => (
          <button key={v || 'all'} type="button" className={`a-chip ${type === v ? 'is-on' : ''}`} onClick={() => { setType(v); setPage(1); }}>
            {l}
          </button>
        ))}
      </div>
      {!data ? (
        <Spinner />
      ) : !data.items.length ? (
        <Empty icon="image">Aucun fichier.</Empty>
      ) : (
        <>
          <div className="a-library">
            {data.items.map((m) => (
              <figure key={m._id} className="a-library__item">
                <div className="a-library__media">
                  {m.resourceType === 'video' ? (
                    <video src={cdn(m.url, { video: true })} muted playsInline preload="metadata" controls />
                  ) : (
                    <img src={cdn(m.url, { width: 400 })} alt="" loading="lazy" />
                  )}
                </div>
                <figcaption>
                  <strong title={m.originalName}>{m.originalName || m.publicId.split('/').pop()}</strong>
                  <span>
                    {m.width && m.height ? `${m.width}×${m.height} · ` : ''}
                    {size(m.bytes)}
                    {m.duration ? ` · ${Math.round(m.duration)} s` : ''}
                  </span>
                  <span>{fmtDateTime(m.createdAt)}</span>
                  <div className="a-library__tools">
                    <button type="button" className="a-icon-btn" onClick={() => copy(m.url)} title="Copier le lien">
                      <Icon name="share" size={16} />
                    </button>
                    <a className="a-icon-btn" href={m.url} target="_blank" rel="noopener noreferrer" title="Ouvrir">
                      <Icon name="arrow-up-right" size={16} />
                    </a>
                    <button type="button" className="a-icon-btn a-icon-btn--danger" onClick={() => remove(m)} title="Supprimer">
                      <Icon name="trash" size={16} />
                    </button>
                  </div>
                </figcaption>
              </figure>
            ))}
          </div>
          <Pagination page={data.page} pages={data.pages} onPage={setPage} />
        </>
      )}
    </>
  );
}
