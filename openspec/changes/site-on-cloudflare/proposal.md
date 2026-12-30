# Le site actuel servi par Cloudflare

## Why

Le serveur de la nouvelle app est écrit pour Cloudflare. Le site actuel est servi par Vercel et garde ses données chez Supabase. Florian veut basculer le site aussi, pour ne plus suivre qu'un seul hébergeur à terme.

Ce change déplace le site sans le réécrire, et met les anciennes données à l'abri.

## Ce qui existe déjà

- `vercel.json` : Vercel construit le site avec `npm run build`, sert `apps/web/dist`, et renvoie `index.html` pour toute adresse inconnue. Il n'y a pas de code serveur chez Vercel.
- `server/` : le serveur de la nouvelle app (Worker et base D1), pas en ligne. Son modèle est différent : des groupes et plusieurs jeux.
- `supabase/` : les tables, 78 définitions de fonctions SQL et 53 définitions de règles d'accès, réparties dans les migrations, plus deux fonctions de paiement. Le site appelle cette base directement depuis le navigateur.
- La base était **en pause** chez Supabase le 2026-12-24. Elle a été relancée le 2026-12-29. Une base gratuite se met en pause après environ sept jours de faible activité.

Un essai jetable, hors du dépôt, a servi le site construit avec l'outil local de Cloudflare. L'accueil, un lien profond, le rechargement et l'ouverture hors ligne fonctionnent dans Chromium. La connexion et les données n'ont pas pu être essayées.

## What Changes

- **Le site est servi par Cloudflare**, avec les mêmes adresses et le même comportement.
- **Une vérification automatique** compare les réponses du site à ce qui est attendu, en local puis en ligne.
- **Les anciennes données sont copiées** avant toute autre action sur la base.
- **Le nom de domaine bascule en dernier**, une fois le site vérifié sur une adresse provisoire. Vercel reste prêt pendant deux semaines.

## Capabilities

### New Capabilities

- `web-hosting` : servir le site, ses liens et son mode hors ligne.

### Modified Capabilities

Aucune.

## Impact

- Nouveaux fichiers : `apps/web/wrangler.jsonc` et un script de vérification.
- `docs/deployment.md`, `docs/supabase.md`, `docs/auth-identity.md` et `README.md` décrivent le nouvel hébergement.
- `vercel.json` est retiré à la fin, pas avant.
- Aucun changement dans les écrans, les calculs, `supabase/migrations/` ni `server/`.

## Décisions

| Question | Décision | Qui, quand |
| --- | --- | --- |
| Le site actuel passe-t-il aussi sur Cloudflare ? | Oui | Florian, 2026-12-24 |
| Réécrit-on l'ancienne base sur Cloudflare ? | Non : on la copie, et ses données utiles passent dans la nouvelle app (change `import-first-party`) | Florian, 2026-12-24 et 2026-12-30 |
| Sur quel compte Cloudflare ? | Son compte personnel | Florian, 2026-12-24 |
| Quand couper Vercel ? | Deux semaines après la bascule du domaine, sans incident | Proposé par l'agent, à valider |

## Hors périmètre

- Réécrire la connexion, les droits d'accès, les calculs ELO ou le paiement pour D1. Ce serait refaire un produit que la nouvelle app doit remplacer.
- Reprendre les anciens matchs dans la nouvelle app : c'est le change `import-first-party`.
- Mettre en ligne le serveur de la nouvelle app.
- Éteindre ou supprimer le projet Supabase.

## Risques

- **Le site dépend encore de Supabase.** Tant que la base est en pause, la connexion et les données ne marchent pas, chez Vercel comme chez Cloudflare. Après une relance, elle se remettra en pause si personne ne joue.
- **Les données peuvent devenir difficiles à récupérer.** Supabase permet de relancer une base gratuite pendant un an après sa pause. La date de la pause n'est pas connue : la copie passe donc en premier.
- **Changer les serveurs de noms touche tout le domaine**, emails compris. Chaque enregistrement est comparé avant le changement.
- **La copie contient des données personnelles.** Elle ne va jamais dans ce dépôt, qui est public.
