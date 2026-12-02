import { useEffect, useState } from 'react';
import Icon from '../../components/Icon.jsx';
import { get, put, errorText } from '../api.js';
import { SETTINGS_PAGES } from '../schemas.js';
import { FormFields, LangTabs } from '../fields.jsx';
import { PageHead, Spinner, Empty, useToast, useDirty } from '../kit.jsx';

/** Ne garde que les blocs gérés par la page (l'API refuse les clés inconnues) */
const pick = (settings, blocks) => Object.fromEntries(blocks.map((b) => [b, settings?.[b] ?? (b === 'stats' ? [] : {})]));

export default function SettingsPage({ section }) {
  const cfg = SETTINGS_PAGES[section];
  const toast = useToast();
  const [value, setValue] = useState(null);
  const [lang, setLang] = useState('fr');
  const [saving, setSaving] = useState(false);
  const [dirty, resetDirty] = useDirty(value, value);

  useEffect(() => {
    if (!cfg) return;
    setValue(null);
    get('/admin/settings')
      .then((d) => {
        const v = pick(d.item, cfg.blocks);
        resetDirty(v);
        setValue(v);
      })
      .catch((err) => toast(errorText(err), 'error'));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [section]);

  if (!cfg) return <Empty>Section inconnue.</Empty>;

  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const { item } = await put('/admin/settings', value);
      const v = pick(item, cfg.blocks);
      resetDirty(v);
      setValue(v);
      toast('Paramètres enregistrés — visibles sur le site d’ici une minute');
    } catch (err) {
      toast(errorText(err), 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={save} noValidate className="a-editor">
      <PageHead
        title={cfg.title}
        actions={
          <a className="a-btn a-btn--ghost" href={cfg.publicPath} target="_blank" rel="noopener noreferrer">
            <Icon name="arrow-up-right" size={16} /> Voir sur le site
          </a>
        }
      />
      {!value ? (
        <Spinner />
      ) : (
        <>
          <div className="a-card">
            <LangTabs lang={lang} onChange={setLang} />
            <FormFields fields={cfg.fields} value={value} onChange={setValue} lang={lang} />
          </div>
          <div className={`a-savebar ${dirty ? 'is-dirty' : ''}`}>
            <span>{dirty ? 'Modifications non enregistrées' : 'Tout est enregistré'}</span>
            <button type="submit" className="a-btn a-btn--primary" disabled={saving || !dirty}>
              <Icon name="check" size={18} /> {saving ? 'Enregistrement…' : 'Enregistrer'}
            </button>
          </div>
        </>
      )}
    </form>
  );
}
