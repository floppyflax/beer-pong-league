## Context

Voir `proposal.md` pour le pourquoi. Le site est une application statique : un dossier de fichiers, sans serveur. Le navigateur parle lui-même à Supabase. L'hébergeur peut donc changer sans toucher aux données.

## Goals / Non-Goals

**Goals:**

- Les liens déjà partagés et les QR codes continuent de marcher.
- Chaque étape se vérifie avant la suivante, et la bascule se défait vite.

**Non-Goals:**

- Remplacer Supabase pour le site actuel.
- Partager un Worker entre le site et `server/`.

## Decisions

### 1. Un Worker sans code, qui ne sert que des fichiers

`apps/web/wrangler.jsonc` désigne `./dist` et renvoie `index.html` pour les adresses inconnues (`not_found_handling: "single-page-application"`).

- Autre option : Cloudflare Pages. La documentation de Cloudflare guide désormais de Vercel, et de Pages, vers les Workers.
- Autre option : ajouter le site au Worker de `server/`. Mettre à jour l'un redéploierait l'autre, alors que le site doit disparaître avant le serveur.

### 2. `html_handling: "none"`

Par défaut, Cloudflare redirige `/offline.html` vers `/offline`, et `/index.html` vers `/`. Le site garde ces deux fichiers sur le téléphone pour s'ouvrir hors ligne. Avec `none`, ils répondent directement, sans redirection. Essayé en local :

| Adresse | Réglage par défaut | `none` |
| --- | --- | --- |
| `/`, `/event/abc/join`, `/auth/callback` | 200 | 200 |
| `/offline.html`, `/index.html` | 307 | 200 |

### 3. Un ancien fichier de code recharge la page

Après une mise en ligne, un onglet resté ouvert demande des fichiers qui n'existent plus. `lazyWithRetry.ts` recharge alors la page, que la réponse soit du HTML ou une erreur 404. L'essai local a répondu du HTML, comme Vercel : rien à changer.

### 4. Cloudflare construit le site à chaque push

Workers Builds remplace la construction de Vercel : `npm run build` à la racine, puis `npx wrangler@<version> deploy --config apps/web/wrangler.jsonc`. La version de Wrangler est fixée dans cette commande et notée dans `docs/deployment.md`.

- Wrangler n'entre pas dans les dépendances du site : `server/` a été sorti du monorepo pour la même raison.
- `NODE_VERSION` vaut 22 : Wrangler le demande, et l'essai a construit le site avec cette version.
- Les variables `VITE_*` sont recopiées depuis Vercel dans les variables de construction. Elles finissent dans le code du navigateur : ce ne sont pas des secrets. `STRIPE_SECRET_KEY` reste chez Supabase.

### 5. Un script vérifie n'importe quelle adresse

`apps/web/scripts/check-hosting.mjs <adresse>` appelle les pages du tableau ci-dessus, `/sw.js`, `/manifest.webmanifest` et un fichier de code absent. Il compare le code, le type et la redirection. Le même script sert en local, sur l'adresse provisoire et sur le domaine.

### 6. Copier la base avant tout

Une fois la base relancée : structure, données, comptes et fichiers (avatars et photos de matchs). La copie est vérifiée en comparant le nombre de lignes de chaque table. Elle est gardée hors du dépôt, à l'endroit que Florian choisit.

## Risks / Trade-offs

- [La connexion refuse l'adresse provisoire] → l'ajouter aux Redirect URLs de Supabase avant l'essai, la retirer ensuite.
- [Un téléphone garde l'ancienne version du site] → le domaine ne change pas et `/sw.js` reste revérifié à chaque visite (`max-age=0`).
- [Les deux hébergeurs déploient en même temps pendant deux semaines] → voulu : Vercel reste à jour en cas de retour.

## Migration Plan

1. Copier la base.
2. Mettre le site sur l'adresse provisoire `workers.dev`, et le vérifier.
3. Ajouter le domaine au compte Cloudflare, comparer chaque enregistrement DNS, puis changer les serveurs de noms. Le site est toujours servi par Vercel.
4. Attacher le domaine au Worker, et vérifier.
5. Deux semaines plus tard, retirer `vercel.json` et le projet Vercel.

**Retour en arrière** : détacher le domaine du Worker et remettre l'enregistrement DNS de Vercel dans Cloudflare. Les serveurs de noms ne rechangent pas.

Les étapes 1 à 5 touchent la production. Chacune attend l'accord de Florian.
