# Un seul classement pour tous les jeux

## Why

L'app doit donner envie de se classer entre amis sur n'importe quel jeu, y compris un jeu inventé le soir même. Aujourd'hui, le calcul ne connaît que deux équipes avec un vainqueur : il ne sait pas classer quatre joueurs à Catan, ni accepter une égalité.

Ce change écrit le calcul commun, sans écran ni base de données. C'est la pièce que tout le reste utilisera, et la seule qui se vérifie entièrement par des tests.

## Ce qui existe déjà

- `packages/shared/src/utils/elo.ts` : `calculateEloChange` prend deux équipes et un vainqueur `'A'` ou `'B'`.
- `supabase/migrations/025_elo_server_side.sql` et `033_elo_context_k_factor.sql` : le même calcul côté serveur. Il refuse les égalités (`score_a = score_b`).
- Les règles de points sont décidées depuis le 2026-05-22 : départ à 1000, 64 points en jeu pour un événement, 32 puis 16 après 20 matchs pour une ligue.
- `packages/shared/src/config/sports.ts` décrit cinq sports, mais seul `SportContext` le lit. Aucun écran ni la base n'en dépend.

Ce qui manque : une partie à plus de deux camps, l'égalité, une description de chaque jeu qui pilote la saisie, et un classement séparé par jeu.

## What Changes

- Une **fiche par jeu** : combien de camps, combien de joueurs par camp, ce qu'on saisit, le vocabulaire et le thème. Trois sont prêtes au départ : beer pong, padel, jeux de société.
- Des **jeux créés par le groupe** : un nom et une façon de gagner suffisent. Ils ont leur classement, comme les autres.
- Un **résultat commun** : une partie, ce sont des camps classés par place, avec ex æquo possibles. Chaque façon de saisir (gobelets, sets, score, ordre d'arrivée, vainqueur seul) donne ce même résultat.
- Un **classement recalculé depuis les parties**, par groupe et par jeu, ou pour une seule soirée. Corriger ou retirer une partie suffit à remettre les points justes.
- Rien ne change dans le site actuel, sa base ou ses points.

## Capabilities

### New Capabilities

- `game-catalog` : la fiche de chaque jeu, prête à l'emploi ou créée par un groupe.
- `game-results` : passer d'une saisie à des camps classés par place, et refuser une partie impossible.
- `group-rankings` : le classement d'un groupe ou d'une soirée, pour un jeu, calculé depuis les parties.

### Modified Capabilities

Aucune : `openspec/specs/` est encore vide.

## Impact

- Nouveau dossier `packages/shared/src/games/` et ses tests dans `apps/web/tests/unit/games/`.
- Une ligne ajoutée aux `exports` de `packages/shared/package.json`.
- Aucune dépendance ajoutée, aucune migration, aucun secret, aucun déploiement.

## Décisions

| Question | Décision | Qui, quand |
| --- | --- | --- |
| Un groupe peut-il jouer à plusieurs jeux ? | Oui, avec un classement par jeu | Florian, 2026-12-23 |
| Où ira la base de la nouvelle app ? | Cloudflare. Ce change n'y touche pas, mais son code doit pouvoir y tourner | Florian, 2026-12-23 |
| Quelles règles de points ? | Celles d'aujourd'hui, inchangées | Florian, 2026-05-22 |
| À quoi sert l'app ? | À se classer entre amis sur n'importe quel jeu. Le classement ELO est au centre, les championnats sont un plus | Florian, 2026-12-23 |
| Catan et Uno ont-ils chacun leur classement ? | Non : un seul classement « jeux de société », que l'on peut filtrer sur un titre | Florian, 2026-12-23 |
| Quels jeux sont prêts au départ ? | Beer pong, padel, jeux de société | Florian, 2026-12-23, avec le plan |
| Un padel arrêté à un set partout ? | Match nul | Florian, 2026-12-23, avec le plan |
| Que devient « autre jeu » ? | Le groupe crée ses jeux une fois, puis les choisit dans sa liste. Chacun a son classement | Florian, 2026-12-23, avec le plan |
| Peut-on saisir un score chiffré ? | Oui, avec le plus haut ou le plus bas qui gagne | Florian, 2026-12-23, avec le plan |

## Hors périmètre

- La base, les comptes, les groupes et les soirées enregistrés : change suivant, sur Cloudflare.
- Les écrans mobiles, les couleurs et les images des thèmes. La fiche porte seulement le nom du thème.
- La validation d'un score par l'adversaire. Le classement lit son résultat : seule une partie confirmée compte.
- Les limites de l'offre gratuite et le paiement.
- Le championnat : un début, une fin, un vainqueur, et peut-être plusieurs jeux. C'est un change à part, prévu après la première version, qui lira les mêmes parties.
- Les jeux coopératifs et les records en solo.
- La reprise des anciens matchs dans la nouvelle app.

## Risques

- **Deux descriptions des jeux cohabitent** : `config/sports.ts` et les nouvelles fiches, jusqu'au remplacement du site. Le site garde la sienne, l'app utilise la nouvelle.
- **Deux calculs cohabitent**, l'ancien et le nouveau. Un test les compare sur des matchs à deux équipes et échoue au premier écart.
- **À plus de deux camps, les points gagnés et perdus ne s'annulent pas toujours**, à cause des arrondis. L'écart est de quelques points par partie, comme aujourd'hui en ligue entre un débutant et un confirmé.
