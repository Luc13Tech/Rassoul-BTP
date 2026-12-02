import { useState } from 'react';
import Icon from '../../components/Icon.jsx';
import { post, errorText } from '../api.js';
import { PageHead, useToast, useConfirm } from '../kit.jsx';

function PasswordInput({ value, onChange, autoComplete, label }) {
  const [show, setShow] = useState(false);
  return (
    <label className="a-control">
      <span className="a-label">{label}</span>
      <span className="a-password">
        <input type={show ? 'text' : 'password'} value={value} onChange={(e) => onChange(e.target.value)} autoComplete={autoComplete} required maxLength={128} />
        <button type="button" onClick={() => setShow((s) => !s)} aria-label={show ? 'Masquer' : 'Afficher'}>
          {show ? 'Masquer' : 'Afficher'}
        </button>
      </span>
    </label>
  );
}

export function Login({ onLogged }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const { admin } = await post('/auth/login', { email: email.trim(), password });
      onLogged(admin);
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="a-auth">
      <form className="a-auth__card" onSubmit={submit} noValidate>
        <img src="/brand/logo-rassoul-btp.png" alt="RASSOUL BTP Services" className="a-auth__logo" />
        <h1>Administration</h1>
        <p className="a-auth__sub">Espace réservé à l’équipe RASSOUL BTP Services.</p>
        <label className="a-control">
          <span className="a-label">E-mail</span>
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="username" required autoFocus />
        </label>
        <PasswordInput label="Mot de passe" value={password} onChange={setPassword} autoComplete="current-password" />
        {error && (
          <p className="a-error" role="alert">
            {error}
          </p>
        )}
        <button type="submit" className="a-btn a-btn--primary a-btn--block" disabled={busy || !email || !password}>
          {busy ? 'Connexion…' : 'Se connecter'}
        </button>
        <p className="a-auth__help">Mot de passe oublié ? Demandez au super-administrateur de le réinitialiser.</p>
      </form>
    </div>
  );
}

const RULES = [
  [(p) => p.length >= 12, '12 caractères minimum'],
  [(p) => /[a-z]/.test(p), 'une minuscule'],
  [(p) => /[A-Z]/.test(p), 'une majuscule'],
  [(p) => /\d/.test(p), 'un chiffre'],
];

function ChangePasswordForm({ onDone, submitLabel = 'Enregistrer le nouveau mot de passe' }) {
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirmPwd, setConfirmPwd] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const valid = RULES.every(([fn]) => fn(next)) && next === confirmPwd && current;

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const { admin } = await post('/auth/change-password', { currentPassword: current, newPassword: next });
      setCurrent('');
      setNext('');
      setConfirmPwd('');
      onDone(admin);
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form className="a-stack" onSubmit={submit} noValidate>
      <PasswordInput label="Mot de passe actuel" value={current} onChange={setCurrent} autoComplete="current-password" />
      <PasswordInput label="Nouveau mot de passe" value={next} onChange={setNext} autoComplete="new-password" />
      <ul className="a-rules">
        {RULES.map(([fn, l]) => (
          <li key={l} className={fn(next) ? 'is-ok' : ''}>
            <Icon name="check" size={14} /> {l}
          </li>
        ))}
      </ul>
      <PasswordInput label="Confirmer le nouveau mot de passe" value={confirmPwd} onChange={setConfirmPwd} autoComplete="new-password" />
      {confirmPwd && next !== confirmPwd && <p className="a-error">Les deux mots de passe ne correspondent pas.</p>}
      {error && (
        <p className="a-error" role="alert">
          {error}
        </p>
      )}
      <button type="submit" className="a-btn a-btn--primary a-btn--block" disabled={!valid || busy}>
        {busy ? 'Enregistrement…' : submitLabel}
      </button>
    </form>
  );
}

/** Écran imposé à la première connexion (mot de passe provisoire) */
export function FirstPassword({ admin, onDone, onLogout }) {
  return (
    <div className="a-auth">
      <div className="a-auth__card">
        <img src="/brand/logo-rassoul-btp.png" alt="" className="a-auth__logo" />
        <h1>Bienvenue {admin.name.split(' ')[0]}</h1>
        <p className="a-auth__sub">Pour sécuriser votre compte, choisissez votre propre mot de passe avant de continuer.</p>
        <ChangePasswordForm onDone={onDone} submitLabel="Valider et accéder à l’administration" />
        <button type="button" className="a-link a-auth__help" onClick={onLogout}>
          Se déconnecter
        </button>
      </div>
    </div>
  );
}

/** Page « Mon compte » */
export function Account({ admin, onUpdated, onLogout }) {
  const toast = useToast();
  const confirm = useConfirm();
  const logoutAll = async () => {
    if (!(await confirm({ title: 'Déconnecter tous les appareils ?', message: 'Toutes vos sessions ouvertes (ordinateur, téléphone…) seront fermées, y compris celle-ci.' }))) return;
    try {
      await post('/auth/logout-all');
    } catch {
      /* session déjà fermée */
    }
    onLogout();
  };
  return (
    <>
      <PageHead title="Mon compte" subtitle={`${admin.name} · ${admin.email} · ${admin.role === 'superadmin' ? 'Super-administrateur' : 'Éditeur'}`} />
      <div className="a-two">
        <section className="a-card">
          <h2 className="a-card__title">Changer de mot de passe</h2>
          <ChangePasswordForm
            onDone={(a) => {
              onUpdated(a);
              toast('Mot de passe modifié. Vos autres appareils ont été déconnectés.');
            }}
          />
        </section>
        <section className="a-card">
          <h2 className="a-card__title">Sécurité</h2>
          <p className="a-muted">Votre session expire automatiquement après 8 heures. Après 5 essais de mot de passe incorrects, le compte est bloqué 15 minutes.</p>
          <button type="button" className="a-btn a-btn--ghost" onClick={logoutAll}>
            <Icon name="close" size={16} /> Déconnecter tous mes appareils
          </button>
        </section>
      </div>
    </>
  );
}
