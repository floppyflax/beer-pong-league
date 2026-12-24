# Déploiement

L'application est déployée comme **SPA statique sur Vercel**, le backend étant hébergé chez **Supabase**. Domaine principal : [beer-pong-elo.com](https://beer-pong-elo.com).

## Infrastructure

| Couche | Techno | Notes |
|--------|--------|-------|
| Frontend | Vercel | SPA statique buildée avec Vite |
| Backend | Supabase | Auth, Postgres, Edge Functions |
| Paiement | Stripe | Checkout hébergé |
| Env | Vercel | `VITE_*` injectées au build |

## Prérequis

- Compte Vercel connecté au repo GitHub.
- Projet Supabase configuré (voir [supabase.md](./supabase.md)).
- Variables d'environnement Stripe si on active les paiements (voir [payments.md](./payments.md)).

## Connexion du repo

1. [vercel.com](https://vercel.com) → **Add New Project** → **Import Git Repository**.
2. Sélectionner `floppyflax/beer-pong-league`.
3. Project settings :
   - **Framework Preset** : Vite
   - **Root Directory** : `./`
   - **Build Command** : `npm run build`
   - **Output Directory** : `dist`
   - **Install Command** : `npm install`

## Variables d'environnement Vercel

**Settings → Environment Variables** :

| Variable | Environnements |
|----------|----------------|
| `VITE_SUPABASE_URL` | Production, Preview, Development |
| `VITE_SUPABASE_PUBLIC_KEY` | Production, Preview, Development |
| `VITE_STRIPE_PUBLISHABLE_KEY` (optionnel) | Production, Preview |
| `VITE_STRIPE_PREMIUM_PRICE_ID` (optionnel) | Production, Preview |

Utiliser la **publishable key** Supabase (format `sb_publishable_xxx`), pas l'ancienne `anon key`. Détails : [supabase.md](./supabase.md).

## Déploiement automatique

- Push sur `main` → déploiement **Production**.
- Push sur une autre branche ou ouverture de PR → **Preview deployment** avec URL unique.
- Les edge functions Supabase sont déployées séparément via `supabase functions deploy` (voir [supabase.md](./supabase.md)).

## Déploiement via CLI

```bash
npm i -g vercel
vercel login
vercel link              # associer au projet existant
vercel                   # deploy preview
vercel --prod            # deploy production
```

Logs et monitoring :

```bash
vercel logs
vercel list
vercel dashboard
```

## Domaine

- Principal : `beer-pong-elo.com` (mappé dans Vercel → Settings → Domains).
- URLs Vercel automatiques : `<project>.vercel.app`, `<project>-<branch>.vercel.app`.
- Toutes les URLs doivent être ajoutées dans Supabase → Authentication → URL Configuration → Redirect URLs (voir [auth-identity.md](./auth-identity.md)).

## Passage à Cloudflare

> **État : préparé, pas en ligne.** Vercel sert toujours le site. Le plan et ses étapes sont dans `openspec/changes/site-on-cloudflare/`. Chaque étape ci-dessous touche la production et demande l'accord de Florian.

Seul l'hébergement des fichiers change. Le navigateur continue de parler à Supabase, et les edge functions y restent.

| Fichier | Rôle |
|---|---|
| `apps/web/wrangler.jsonc` | Le réglage : quel dossier servir, et comment répondre à une adresse inconnue |
| `apps/web/scripts/check-hosting.mjs` | Vérifie les réponses du site, à n'importe quelle adresse |
| `apps/web/scripts/check-bundle-secrets.mjs` | Échoue si une clé secrète est dans les fichiers construits |

### Essayer sur son ordinateur

Il faut Node 22 et un `.env.local` rempli. Aucun compte Cloudflare n'est nécessaire.

```bash
npm run build
npx wrangler@4.177.0 dev --config apps/web/wrangler.jsonc     # http://localhost:8787
node apps/web/scripts/check-hosting.mjs http://localhost:8787  # dans un autre terminal
```

### 1. Relier le dépôt

Dans le [tableau de bord Cloudflare](https://dash.cloudflare.com/?to=/:account/workers-and-pages), créer un Worker depuis ce dépôt :

| Réglage | Valeur |
|---|---|
| Nom | `beer-pong-elo`, comme dans `wrangler.jsonc` |
| Branche de production | `main` |
| Dossier racine | `/` |
| Commande de construction | `npm run build` |
| Commande de déploiement | `npx wrangler@4.177.0 deploy --config apps/web/wrangler.jsonc` |
| Commande d'aperçu | `npx wrangler@4.177.0 preview --config apps/web/wrangler.jsonc` |
| Variables de construction | `NODE_VERSION` = `22`, et les `VITE_*` recopiées depuis Vercel |

Les `VITE_*` se mettent dans les variables de **construction**, pas dans celles du Worker : Vite les écrit dans les fichiers du site. Sans elles, le site s'ouvre mais n'atteint pas la base.

### 2. Vérifier l'adresse provisoire

1. Ajouter `https://<adresse provisoire>/auth/callback` aux Redirect URLs de Supabase (voir [supabase.md](./supabase.md)).
2. Lancer `check-hosting.mjs` sur cette adresse.
3. Depuis un téléphone : se connecter par email, créer un événement, saisir un match.

### 3. Basculer le domaine

1. Ajouter `beer-pong-elo.com` au compte Cloudflare. Comparer chaque enregistrement DNS avec l'ancien fournisseur, emails compris (`MX`, `TXT`), et noter celui qui mène à Vercel.
2. Changer les serveurs de noms chez le vendeur du domaine. Vercel sert encore le site.
3. Une fois le domaine actif, remplacer l'enregistrement de Vercel par le domaine du Worker : ajouter `"routes": [{ "pattern": "beer-pong-elo.com", "custom_domain": true }]` à `wrangler.jsonc`, puis déployer.
4. Lancer `check-hosting.mjs https://beer-pong-elo.com`.

### Revenir en arrière

- **Une version du site pose problème** : `npx wrangler@4.177.0 rollback --config apps/web/wrangler.jsonc`.
- **Cloudflare pose problème** : retirer `routes`, détacher le domaine du Worker, puis remettre dans le DNS de Cloudflare l'enregistrement noté à l'étape 3.1. Vercel doit rester en place pendant les deux semaines qui suivent la bascule.

## Post-deploy

Checklist après chaque déploiement prod :

- Ouvrir l'URL, vérifier que l'app charge sans erreur console.
- Tester l'envoi d'un OTP sur un email réel.
- Vérifier qu'un tournoi peut être créé et qu'un match s'enregistre en base.
- Si paiements actifs : tester avec une carte de test Stripe en mode live ? **Non** : utiliser Stripe test mode uniquement.

## Migrations Supabase

Les migrations ne sont **pas** exécutées par Vercel. Les appliquer manuellement :

```bash
supabase db push
```

Ou copier le SQL dans Supabase Dashboard → SQL Editor. Voir `supabase/migrations/`.

## Rollback

- **Vercel** : Dashboard → Deployments → promote une ancienne version en production, ou revert sur Git.
- **Supabase** : les migrations sont forward-only, prévoir des changements backward-compatible.

## Sécurité

- Exposer uniquement la publishable key côté client ; la `STRIPE_SECRET_KEY` et les clés service role Supabase ne doivent **jamais** apparaître dans le bundle.
- Activer la RLS sur toutes les tables Supabase (déjà fait via les migrations).
- Restreindre les Redirect URLs aux domaines contrôlés.
