# Beer Pong League range son produit dans Viby

## Why

Ce change sert la Solution `viby-product-docs`, retenue par l'AUDIT de Beer Pong League. Elle répond au Problème
`viby-prerequisites`, « Les pré-requis de Viby ne sont pas en place ». Ce Problème n'a pas de Retour : il vient de la
liste du bon repo (`plugin/repo-checklist.md` de Viby), lue par la carte « 🧭 AUDIT ».

Ce qui manque à Beer Pong League, tel que l'AUDIT l'a vu :

- Le dossier des Résultats : `docs/product/outcomes/`.
- Le dossier des Problèmes : `docs/product/problems/`. L'AUDIT l'a créé depuis, sans `README.md`.
- Le dossier des Solutions : `docs/product/solutions/`. L'AUDIT l'a créé depuis, sans `README.md`.
- Le dossier des Retours : `docs/feedbacks/`.
- Les specs OpenSpec du repo : `openspec/specs/` existe, mais il est vide.
- Un dossier de changes à jour : `openspec/changes/` et son archive existent, vides.

Sans ces dossiers, l'Artefact du Produit est vide, et les cartes de Viby n'ont rien à lire.

Les plans, eux, existent déjà, mais hors de Viby : 23 lignes encore ouvertes et un backlog long terme dans
`docs/roadmap.md`, une liste de dettes et 4 tâches d'administration dans `docs/tech-debt.md`. Les deux listes sont en
retard sur le code. Deux exemples : l'avatar est noté « à faire » alors que l'app sait l'envoyer (migration
`032_propagate_user_avatar.sql`), et la dette H est ouverte alors que `verify-payment-session` vérifie le jeton.

## Ce qui existe déjà

| Outil | Ce qu'il fait | Ce qu'il ne fait pas |
|---|---|---|
| OpenSpec (`openspec init`) | crée `openspec/specs/` et `openspec/changes/` | ranger les Résultats, Problèmes, Solutions et Retours |
| Viby (cartes 🎯 STRAT, 📥 TRIAGE, 🔎 EXPLORE) | écrivent un nœud dans son dossier | créer les dossiers d'un coup, reprendre une ancienne roadmap |
| `docs/roadmap.md`, `docs/tech-debt.md` | listent les plans et les dettes | se tenir à jour, se lire dans l'Artefact |

## What Changes

Les exigences de la spec type `product-docs` de Viby, pour les points qui manquent :

- Le dossier des Résultats, avec au moins un Résultat, écrit par une carte « 🎯 STRAT » une fois la vision posée.
- Le dossier des Problèmes, avec son `README.md`.
- Le dossier des Solutions, avec son `README.md`.
- Le dossier des Retours, avec son `README.md`.
- Les specs OpenSpec du repo, écrites capacité par capacité, quand un change les touche.
- Un dossier de changes à jour.

Propre à ce repo, la reprise des anciens plans. Chaque ligne est d'abord comparée au code, puis rangée :

| Ancienne ligne | Où elle va |
|---|---|
| Déjà faite dans le code | nulle part ; elle est listée comme faite dans le bilan du rangement |
| Une fonction prévue, ouverte dans la roadmap | une Solution `open`, sous un Problème marqué « sans Retour » |
| Une idée du « Backlog long terme » | une seule Recherche, qui les garde toutes jusqu'à ce que la vision soit posée |
| Une dette du code | un fichier dans `docs/debt/` |
| Un geste hors code (secret, réglage GitHub) | un fichier dans `docs/tasks/` |
| Une question ouverte | un fichier dans `docs/research/` |
| La vision, les personas, les métriques visées | restent dans l'archive, en matière pour la carte « 🎯 STRAT » |

À la fin, `docs/roadmap.md` et `docs/tech-debt.md` partent dans `docs/archive/`, et les liens vers eux sont corrigés.

## Capabilities

### New Capabilities

- `product-docs` : les dossiers du produit et d'OpenSpec de Beer Pong League.

### Modified Capabilities

Aucune.

## Décisions

| Question | Décision | Qui, quand |
|---|---|---|
| Lancer ce rangement ? | Oui | Florian, 2026-12-23 |
| Reprendre les anciens plans dans ce même change ? | Oui | par défaut, le 2026-12-23 : recommandation de l'agent, prise par le coordinateur du projet ; Florian peut la changer en relisant la PR |
| Fixer la vision et les priorités ici ? | Non, elles se décident à part | idem |
| Placer la Solution `viby-product-docs` dans une release et une Activité ? | Pas maintenant : la question se pose avec les priorités | idem |
| Écrire d'un coup la spec de tout ce que l'app fait déjà ? | Non, seulement quand un change touche la capacité | idem |

## Hors périmètre

- Écrire la vision, un Goal ou un Résultat : c'est le travail de la carte « 🎯 STRAT ».
- Retenir, prioriser ou placer une Solution dans une release. Toute Solution reprise reste `open`.
- Les prix et le modèle économique : le repo est public.
- Ranger les autres docs techniques, et changer le code de l'app.

## Risques

- La vision peut rendre des Solutions inutiles. Elles restent `open` : les abandonner ne coûte qu'une ligne.
- Une ligne peut être classée « déjà faite » à tort. Chacune cite le fichier qui le prouve.
- Un Problème sans Retour est une hypothèse. Il le dit dans son texte.
