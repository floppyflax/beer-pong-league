# Les saisons d'un groupe et leurs champions

## Why

Le classement dit qui est le plus fort, et il bouge peu une fois que chacun a trouvé son niveau. Une bande qui joue chaque semaine a besoin d'un titre à reprendre : une saison repart de zéro pour tous et désigne un champion.

Ce change écrit le calcul des saisons et les donne à lire sur le serveur, encore local. Les écrans viennent après.

## Ce qui existe déjà

- `packages/shared/src/games/ranking.ts` : `rankGames` donne le niveau de chaque joueur et les points pris à chaque partie. Une saison se calcule à partir de cette liste.
- `server/` : les groupes, leur date de création, leurs parties et leur classement. Il n'est pas en ligne.
- `supabase/migrations/028_league_seasons.sql` et `030_finish_league_season.sql` : les saisons du site actuel. L'admin clôt une saison, le classement est copié dans une archive, puis tout le monde repart à 1000. Cette partie ne bouge pas.
- `apps/web/src/pages/CreateLeague.tsx` : une saison y dure 90 jours par défaut.

Ce qui manque : un compteur de saison à côté du niveau, un calendrier et un champion.

## What Changes

- **Un calendrier par groupe.** Une saison dure trois mois et la suivante s'ouvre toute seule. Tous les jeux du groupe finissent le même jour.
- **Des points de saison par jeu** : la somme des points gagnés et perdus pendant la saison. Le niveau, lui, ne repart jamais.
- **Un champion par jeu et par saison** : celui qui a pris le plus de points.
- **Un nouveau venu est hors classement** pendant sa première saison, sauf si le jeu lui-même débute.
- **Deux lectures sur le serveur** : la saison en cours, à côté du classement, et les saisons finies avec leur champion.

Exemple au padel, dans un groupe créé le 23 décembre 2026. En saison 2, Dan prend plus de points qu'Ana, qui garde pourtant le meilleur niveau :

| Joueur | Points de la saison 1 (jusqu'au 31 mars) | Points de la saison 2 (avril à juin) | Niveau à la fin |
| --- | --- | --- | --- |
| Ana | **+48, championne** | -2 | **1046** |
| Dan | -16 | **+32, champion** | 1016 |
| Bob | -16 | +2 | 986 |
| Chloé | -16 | -32 | 952 |

## Capabilities

### New Capabilities

- `seasons` : le calendrier d'un groupe, les points de la saison, le champion et les saisons passées.

### Modified Capabilities

Aucune. `group-rankings` et `game-recording` servent tels quels.

## Impact

- Un fichier dans `packages/shared/src/games/`, avec ses tests.
- Deux lectures dans `server/src/games.ts`. Aucune nouvelle table, aucune migration.
- Aucun changement dans `apps/web/`, `apps/mobile/`, `supabase/` ni sur le site en ligne.

## Décisions

| Question | Décision | Qui, quand |
| --- | --- | --- |
| Que devient l'ELO à la fin d'une saison ? | Il reste. Les points de la saison repartent à zéro pour tous et désignent le champion | Florian, 2026-12-23 |
| Pour qui construire d'abord ? | La bande qui joue chaque semaine, en commençant par le padel | Florian, 2026-12-23 |
| Combien de temps dure une saison ? | Trois mois entiers, comme les 90 jours par défaut du site. La première finit avec le troisième mois qui suit la création du groupe | Proposé par l'agent, à valider avec le plan |
| Comment se comptent ses points ? | La somme des points ELO gagnés et perdus pendant la saison | Proposé par l'agent, à valider avec le plan |
| Qui lance la saison suivante ? | Personne : elle s'ouvre toute seule. Sur le site, c'est l'admin | Proposé par l'agent, à valider avec le plan |
| Un calendrier par jeu, ou un pour le groupe ? | Un pour le groupe : une seule date à retenir, et un champion par jeu ce jour-là | Proposé par l'agent, à valider avec le plan |
| Un nouveau venu peut-il être champion ? | Pas pendant sa première saison à ce jeu, sauf si tout le monde y débute | Proposé par l'agent, à valider avec le plan |
| Une correction peut-elle changer un ancien champion ? | Oui : le titre suit toujours les parties, comme le classement | Proposé par l'agent, à valider avec le plan |

## Hors périmètre

- Choisir la durée, finir une saison en avance ou mettre un groupe en pause. Le site le permet. Ici, on attend qu'une bande le demande.
- Les écrans. Celui de fin de saison montre un bouton « Lancer la saison 2 » : son texte sera à revoir, puisque la saison 2 est déjà ouverte.
- Prévenir la bande que la saison finit, et les titres sur la fiche d'un joueur.
- Les soirées et les tournois, et leur vainqueur.
- Sortir du classement après 30 jours sans jouer.
- Ce qu'un groupe qui ne paie pas perd après sa première saison.
- Les saisons du site actuel et leurs archives.

## Risques

- **Un champion peut changer après coup**, si quelqu'un corrige ou ajoute une partie d'une saison finie. C'est voulu pour une bande qui se connaît. Avant d'ouvrir l'app à d'autres, il faudra peut-être figer un titre au bout de quelques jours.
- **Un ami qui arrive en début de saison attend jusqu'à trois mois** pour jouer le titre. Il a quand même son niveau, ses points et ses rivaux.
- **Le premier a un petit intérêt à ne plus jouer.** Dans la simulation, celui qui mène à deux semaines de la fin gagne 74 fois sur 100 en jouant, et 82 fois en s'arrêtant. L'écart ne justifie pas une règle de plus tant que personne ne le fait.
- **La coupure tombe à 4 h du matin, heure universelle.** C'est la nuit en Europe, mais le soir en Amérique.
