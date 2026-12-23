# Les groupes et leurs parties sur Cloudflare

## Why

Le calcul commun à tous les jeux existe, mais rien ne garde les parties. Une bande qui joue au padel chaque semaine doit retrouver son classement d'une séance à l'autre, sur tous ses téléphones.

Ce change écrit le serveur de la nouvelle app : les groupes, leurs joueurs, leurs parties et leur classement. Il tourne et se teste en entier sur un ordinateur, sans compte Cloudflare. La mise en ligne est une étape à part.

## Ce qui existe déjà

- `packages/shared/src/games/` : les fiches de jeu, le passage d'une saisie à un résultat, et le classement. Ces fonctions n'ont besoin ni de React ni de Supabase.
- `docs/auth-identity.md` : le site laisse jouer sans compte. Rattacher ensuite un compte oblige à réécrire les joueurs de chaque match, ligue et événement.
- `supabase/migrations/` : la base du site, faite pour deux équipes et un seul jeu par ligue. Elle ne bouge pas.
- `apps/mobile/` : une app dont trois écrans seulement lisent de vraies données.

Ce qui manque : un groupe qui joue à plusieurs jeux, une base qui accepte plus de deux camps, et un serveur que la nouvelle app peut appeler.

## What Changes

- **Jouer sans compte.** L'app reçoit une identité au premier lancement. L'email, Apple et Google viendront s'y ajouter dans un autre change.
- **Un groupe** réunit des joueurs, avec ou sans l'app. On y entre par un lien privé, puis on choisit son nom dans la liste.
- **Des jeux par groupe** : les trois prêts à l'emploi, et ceux que le groupe crée.
- **Des parties** saisies par n'importe quel membre, qui comptent aussitôt. Leur auteur ou l'admin peut les corriger ou les retirer.
- **Un classement par jeu**, calculé par le serveur avec le code partagé.

## Capabilities

### New Capabilities

- `device-session` : reconnaître une personne d'une ouverture de l'app à l'autre, sans compte.
- `groups` : créer un groupe, y ajouter et renommer des joueurs, le rejoindre, l'administrer, et y créer des jeux.
- `game-recording` : saisir, corriger et retirer une partie, puis lire l'historique et le classement.

### Modified Capabilities

Aucune. Les règles de `game-catalog`, `game-results` et `group-rankings` servent telles quelles.

## Impact

- Un dossier `server/`, avec ses propres dépendances et son propre fichier de verrouillage. Celles du site ne changent pas.
- Une tâche de plus dans la CI, sous Node 22.
- Trois lignes dans `.gitignore`, pour les secrets, la base locale et les types générés du serveur.
- Aucun changement dans `apps/web/`, `apps/mobile/`, `supabase/` ni sur le site en ligne.
- Rien n'est créé sur un compte Cloudflare.

## Décisions

| Question | Décision | Qui, quand |
| --- | --- | --- |
| Où va la base de la nouvelle app ? | Cloudflare | Florian, 2026-12-23 |
| Pour qui construire d'abord ? | La bande qui joue chaque semaine, en commençant par le padel | Florian, 2026-12-23 |
| Un groupe peut-il jouer à plusieurs jeux ? | Oui, avec un classement par jeu | Florian, 2026-12-23 |
| Que devient l'ELO à la fin d'une saison ? | Il reste. Les points de la saison se comptent à part, dans un autre change | Florian, 2026-12-23 |
| Faut-il un compte pour jouer ? | Non au début. Le compte arrive avant la sortie sur les stores | Proposé par l'agent, à valider avec le plan |
| L'adversaire doit-il valider le score ? | Non : la partie compte aussitôt. Un seul téléphone suffit donc pour toute la bande | Proposé par l'agent, à valider avec le plan |
| Qui peut corriger une partie ? | Celui qui l'a saisie, ou l'admin du groupe | Proposé par l'agent, à valider avec le plan |
| Où sont stockées les données ? | Dans l'Union européenne. Ce choix ne se change plus après la création de la base | Proposé par l'agent, à valider avec le plan |

## Hors périmètre

- La mise en ligne, le choix du compte Cloudflare, le nom de domaine et la limite de requêtes par appareil. Rien de public avant ce change-là.
- L'email, Apple, Google, la récupération après une perte de téléphone et la suppression du compte. Obligatoires avant les stores.
- Les saisons, puis les soirées et les tournois.
- Contester un score depuis le lien du groupe, les notifications et le classement en direct sur une télé.
- L'offre payante et ses limites.
- Les écrans de l'app, et la saisie gardée sur le téléphone quand le réseau manque. Le serveur accepte déjà de recevoir une partie en retard, ou deux fois.
- La reprise des anciens matchs du site.

## Risques

- **Un téléphone perdu fait perdre l'accès**, tant que le compte n'existe pas. L'admin peut libérer la place : la personne rejoint le groupe de nouveau et retrouve son historique. S'il s'agit du téléphone de l'admin, rien ne permet de reprendre la main. C'est acceptable en test, pas sur les stores.
- **Le lien du groupe donne accès au groupe** à toute personne qui le reçoit. L'admin peut le remplacer.
- **Le serveur gratuit s'arrête à 10 ms de calcul par demande.** Un classement de 1 000 parties en prend environ 6 sur la machine de développement. L'offre à 5 $ par mois lève cette limite. Elle est aussi nécessaire pour envoyer des emails depuis Cloudflare : à prévoir avant d'ouvrir l'app à d'autres.
- **Deux bases cohabitent** jusqu'au remplacement du site. Elles n'échangent rien.
