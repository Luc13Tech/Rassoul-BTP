# RASSOUL BTP Services — Plateforme web

Site public bilingue (français / anglais) de **RASSOUL BTP Services** — *La lumière dans la construction* — hébergé sur Vercel à l'adresse **https://rassoul-btp-services.com**.

Tout le contenu (textes, vidéo d'accueil, services, formations, réalisations, partenaires, coordonnées, réglages de facture, SEO) vient de l'API [`Backend-Rassoul-BTP`](https://github.com/Luc13Tech/Backend-Rassoul-BTP) hébergée sur Render (`https://backend-rassoul-btp.onrender.com`), relayée par Vercel sous `rassoul-btp-services.com/api` et se modifie depuis l'administration. Si l'API est momentanément injoignable, le site affiche automatiquement une copie de secours intégrée (`src/data/fallback.json`).

## Fonctionnalités

- **Accueil vidéo** adaptée à chaque écran : vidéo verticale plein écran sur téléphone, version paysage (vidéo entière au centre sur fond flouté) sur ordinateur et tablette. Pause automatique si l'utilisateur limite les animations ou économise ses données, bouton lecture/pause.
- **Services**, **formations** et **réalisations** avec une page détaillée chacun.
- **Inscription aux formations** : formulaire complet → demande enregistrée dans l'administration (référence `INS-…`) → ouverture de la messagerie avec l'e-mail prérempli vers la boîte de réception définie dans l'admin.
- **Contact / demande de devis** : même principe (références `CTC-…` / `DEV-…`).
- **Facture** : génération ouverte à tous, numérotée par le serveur (`FACT-2026-0001`), montants recalculés côté serveur, montant en lettres, aperçu, **PDF A4 avec le logo** et impression.
- Français / anglais (bouton FR/EN, `?lang=en`), SEO (titres, descriptions, Open Graph, hreflang, données structurées, sitemap), application installable (PWA), bouton WhatsApp.

## Administration — `/secret`

Accessible uniquement par l'adresse **https://rassoul-btp-services.com/secret** (aucun lien sur le site, non indexée, code chargé seulement sur cette adresse).

- Connexion, mot de passe provisoire à changer à la première connexion, session de 8 h, verrouillage après 5 échecs
- **Demandes** (inscriptions, devis, messages) : filtres, statut, notes internes, réponse WhatsApp / e-mail / appel, export Excel
- **Factures** : liste, recherche, total émis, PDF, annulation motivée
- **Contenu** : accueil & vidéo (verticale / horizontale), services, formations, réalisations, catégories, partenaires, à propos, titres et textes — chaque texte en français et en anglais, photos et vidéos multiples envoyées directement à Cloudinary
- **Réglages** : coordonnées (WhatsApp, e-mail de réception…), réglages de facture (logo, RC/NINEA, TVA, préfixe, paiement), référencement
- **Médiathèque**, **administrateurs** (super-administrateur / éditeur) et **journal d'activité**

## Développement

```bash
npm install
cp .env.example .env
npm run dev        # http://localhost:5173
npm run build      # dossier dist/
```

## Déploiement sur Vercel

1. Importer le dépôt `Luc13Tech/Rassoul-BTP` (branche `main`) — Vercel détecte Vite.
2. Aucune variable nécessaire : `/api/*` est relayé vers Render par `vercel.json` (même domaine → cookies de l'administration compatibles avec tous les navigateurs).
3. Domaines : `rassoul-btp-services.com` et `www.rassoul-btp-services.com`.
4. `vercel.json` gère le relais de l'API, les routes du site, le sitemap (servi par l'API) et les en-têtes de cache et de sécurité.
5. Administration : `https://rassoul-btp-services.com/secret` (aucun lien sur le site, non indexée).

## Structure

```
index.html                 balises SEO + données structurées
public/
  brand/                   logos (couleur, clair, emblème, complet), image de partage
  icons/                   favicon, icônes de l'application
  videos/                  vidéo d'accueil verticale + paysage, images d'attente
  sw.js                    service worker — incrémenter CACHE_VERSION à chaque livraison
  manifest.webmanifest, robots.txt
src/
  App.jsx, main.jsx
  lib/                     routeur, langues, API, données du site, SEO, formulaires, PDF facture
  components/              en-tête, pied de page, vidéo d'accueil, cartes, formulaires, icônes
  pages/                   Accueil, À propos, Services, Formations, Réalisations, Partenaires, Facture, Contact, 404
  admin/                   administration (/secret) : connexion, pages, formulaires, envoi Cloudinary, styles
  styles/                  charte « Brique & Lumière » (Times New Roman, brun terre, orange chantier, ivoire)
  data/fallback.json       copie de secours du contenu
legacy/index-v1.html       ancienne version du site (conservée pour référence, non publiée)
```
