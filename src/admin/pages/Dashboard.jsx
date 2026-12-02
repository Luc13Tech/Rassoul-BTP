import { useEffect, useState } from 'react';
import Icon from '../../components/Icon.jsx';
import { Link } from '../../lib/router.jsx';
import { get, errorText } from '../api.js';
import { ADMIN_BASE } from '../config.js';
import { PageHead, Spinner, Badge, Empty, useToast, fmtDateTime, fmtMoney } from '../kit.jsx';
import { TYPE_LABEL, STATUS } from './Messages.jsx';

export default function Dashboard({ admin }) {
  const toast = useToast();
  const [d, setD] = useState(null);

  useEffect(() => {
    get('/admin/dashboard')
      .then(setD)
      .catch((err) => toast(errorText(err), 'error'));
  }, [toast]);

  const hour = new Date().getHours();
  const hello = hour < 18 ? 'Bonjour' : 'Bonsoir';

  if (!d) return <Spinner />;
  const cards = [
    { label: 'Nouvelles demandes', value: d.counts.newMessages, icon: 'mail', to: `${ADMIN_BASE}/demandes?status=nouveau`, accent: true },
    { label: 'Factures ce mois', value: d.invoicesMonth.count, sub: fmtMoney(d.invoicesMonth.total), icon: 'file-text', to: `${ADMIN_BASE}/factures` },
    { label: 'Inscriptions (total)', value: d.messagesByType.inscription || 0, icon: 'graduation', to: `${ADMIN_BASE}/demandes?type=inscription` },
    { label: 'Demandes de devis', value: d.messagesByType.devis || 0, icon: 'pencil-ruler', to: `${ADMIN_BASE}/demandes?type=devis` },
  ];
  const content = [
    { label: 'Services', value: d.counts.services, to: `${ADMIN_BASE}/services`, icon: 'hard-hat' },
    { label: 'Formations', value: d.counts.formations, to: `${ADMIN_BASE}/formations`, icon: 'graduation' },
    { label: 'Réalisations', value: d.counts.realisations, to: `${ADMIN_BASE}/realisations`, icon: 'building' },
    { label: 'Partenaires', value: d.counts.partners, to: `${ADMIN_BASE}/partners`, icon: 'users' },
  ];

  return (
    <>
      <PageHead title={`${hello}, ${admin.name.split(' ')[0]}`} subtitle="Voici l’activité de la plateforme RASSOUL BTP Services." />
      <div className="a-kpis">
        {cards.map((c) => (
          <Link key={c.label} to={c.to} className={`a-kpi ${c.accent ? 'a-kpi--accent' : ''}`}>
            <span className="a-kpi__icon">
              <Icon name={c.icon} size={22} />
            </span>
            <span className="a-kpi__value">{c.value}</span>
            <span className="a-kpi__label">{c.label}</span>
            {c.sub && <span className="a-kpi__sub">{c.sub}</span>}
          </Link>
        ))}
      </div>

      <div className="a-two">
        <section className="a-card">
          <div className="a-card__head">
            <h2>Dernières demandes</h2>
            <Link to={`${ADMIN_BASE}/demandes`} className="a-link">
              Tout voir
            </Link>
          </div>
          {d.latestMessages.length ? (
            <ul className="a-mini-list">
              {d.latestMessages.map((m) => (
                <li key={m._id}>
                  <Link to={`${ADMIN_BASE}/demandes?id=${m._id}`}>
                    <span>
                      <strong>{m.name}</strong>
                      <small>
                        {TYPE_LABEL[m.type]}
                        {m.formationTitle ? ` · ${m.formationTitle}` : ''} · {fmtDateTime(m.createdAt)}
                      </small>
                    </span>
                    <Badge tone={STATUS[m.status]?.tone}>{STATUS[m.status]?.label}</Badge>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <Empty icon="mail">Aucune demande pour le moment.</Empty>
          )}
        </section>

        <section className="a-card">
          <div className="a-card__head">
            <h2>Dernières factures</h2>
            <Link to={`${ADMIN_BASE}/factures`} className="a-link">
              Tout voir
            </Link>
          </div>
          {d.latestInvoices.length ? (
            <ul className="a-mini-list">
              {d.latestInvoices.map((f) => (
                <li key={f._id}>
                  <Link to={`${ADMIN_BASE}/factures?id=${f._id}`}>
                    <span>
                      <strong>{f.number}</strong>
                      <small>
                        {f.client?.name} · {fmtDateTime(f.createdAt)}
                      </small>
                    </span>
                    <span className={f.status === 'annulee' ? 'a-strike' : 'a-amount'}>{fmtMoney(f.total)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <Empty icon="file-text">Aucune facture pour le moment.</Empty>
          )}
        </section>
      </div>

      <section className="a-card">
        <div className="a-card__head">
          <h2>Contenu du site</h2>
          <a href="/" target="_blank" rel="noopener noreferrer" className="a-link">
            Ouvrir le site
          </a>
        </div>
        <div className="a-content-grid">
          {content.map((c) => (
            <Link key={c.label} to={c.to} className="a-content-tile">
              <Icon name={c.icon} size={22} />
              <strong>{c.value}</strong>
              <span>{c.label}</span>
            </Link>
          ))}
        </div>
      </section>
    </>
  );
}
