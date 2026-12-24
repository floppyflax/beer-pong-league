## Context

Voir `proposal.md` pour le pourquoi. Trois faits guident l'approche :

- `rankGames` rejoue déjà toutes les parties d'un jeu et rend, pour chaque joueur, les points pris à chacune. Une saison est une partie de cette liste.
- Le serveur ne garde aucun classement. Les saisons suivent la même règle.
- L'app affiche le niveau et la saison côte à côte, sur le même écran. Les deux doivent venir du même calcul.

## Goals / Non-Goals

**Goals:**

- Niveau et points de saison ne peuvent pas se contredire.
- La même réponse sur tous les téléphones, sans que personne ait un bouton à toucher.
- Aucune table et aucune migration.

**Non-Goals:**

- Un calendrier que le groupe règle lui-même.
- Garder une copie des saisons finies.
- Un calcul général « entre deux dates ». La soirée en aura peut-être besoin : on le sortira à ce moment-là.

## Decisions

### 1. Un calendrier qui se déduit de la date de création du groupe

Le numéro de saison d'une date se calcule à partir du nombre de mois qui la sépare de la création du groupe. La saison 1 couvre le mois de création et les trois suivants, puis chaque saison couvre trois mois. Une date antérieure au groupe tombe en saison 1.

- Autre option : partir de la première partie de chaque jeu. Corriger ou retirer cette partie décalerait toutes les saisons, donc d'anciens champions. La date de création du groupe, elle, ne change jamais.
- Autre option : une table des saisons, comme sur le site. Elle devient utile le jour où un groupe peut choisir sa durée ou finir plus tôt. Elle se remplira alors avec les dates calculées ici.
- Autre option : les trimestres de l'année. Un groupe créé le 23 décembre aurait une première saison de huit jours.

### 2. La coupure au premier du mois, à 4 h en heure universelle

Une séance du soir reste dans une seule saison, partout en Europe. La fin se dit simplement : « jusqu'au 31 mars ». Partir du premier du mois évite aussi le cas du 30 novembre plus trois mois.

- Autre option : l'heure locale du groupe. Il faudrait la demander, la garder et embarquer les fuseaux horaires dans l'app, pour un écart de quelques heures quatre fois par an.

### 3. Les points de la saison sont la somme des points ELO

- Autre option : le meilleur niveau à la fin de la saison gagne. Dans la simulation du document de vision, le plus fort est alors champion trois fois sur quatre.
- Autre option : compter les victoires. Celui qui joue le plus aurait l'avantage, et battre plus fort que soi ne rapporterait rien de plus.

Simulation avec le calcul du dépôt : 4 000 bandes, une séance de trois sets par semaine en changeant de partenaire, saisons 2 à 4. Les niveaux y sont fixes, et le plus fort bat le plus faible 84 fois sur 100 à un contre un. C'est un modèle, pas une mesure.

| Bande | Chances de titre, du plus fort au plus faible | Titres partagés |
| --- | --- | --- |
| 4 joueurs, toujours là | 38, 28, 20 et 14 % | 2 % |
| 6 joueurs, présents 8 fois sur 10 | 28, 23, 18, 14, 10 et 7 % | 1 % |

Le plus fort garde un avantage, et le plus faible peut gagner. Partager le titre est assez rare pour se passer d'un départage.

La même simulation écarte une règle de présence minimale. Un joueur moyen présent 15 % du temps, dans une bande de huit, n'a que 6 % de chances de titre : venir peu n'avantage pas.

### 4. Un nouveau venu a des points, mais pas de place

Tout le monde démarre à 1000. Un bon joueur qui arrive dans une bande déjà classée monte donc vite, sans avoir progressé. Chances de titre d'un nouveau venu aussi fort que les meilleurs, au padel, dans une bande de six :

| Règle | Saison où il arrive | Saison suivante |
| --- | --- | --- |
| Aucune | 55 % | 32 % |
| Ses 10 premières parties ne comptent pas | 34 % | 32 % |
| Hors classement la première saison (retenu) | 0 % | 32 % |

La règle des 10 parties est plus juste au padel, mais pas ailleurs : pour des jeux de société à quatre parties par saison, elle priverait un nouveau venu de points pendant plus de deux saisons. La règle retenue vaut pour tous les jeux et se dit en une phrase : « Ta première saison règle ton niveau, tu joues le titre dès la suivante. »

La saison où le groupe découvre un jeu fait exception, car tout le monde y part du même point.

### 5. Une fonction partagée, appelée après `rankGames`

Un fichier `packages/shared/src/games/seasons.ts` contient :

- le numéro de saison d'une date, et les dates d'une saison ;
- le classement de chaque saison, à partir du résultat de `rankGames` et des parties.

`ranking.ts` ne change pas. L'app pourra appeler les mêmes fonctions, par exemple pour écrire « Gagne, et tu prends la tête de la saison ».

### 6. Deux lectures sur le serveur

| Adresse | Réponse |
| --- | --- |
| `GET …/rankings/:sheetId` | Comme aujourd'hui, avec en plus `season` : numéro, début, fin et joueurs de la saison en cours |
| `GET …/rankings/:sheetId/seasons` | Les saisons finies où ce jeu a été joué, la plus récente d'abord |

- Un joueur de saison a ses points, son nombre de parties et sa place, ou `null` s'il est hors classement.
- Le champion est le joueur à la place 1 d'une saison finie. Aucun champ de plus ne le répète.
- Les deux adresses sont derrière la porte d'entrée du groupe, et le filtre `?title=` y vaut comme pour le classement.

## Risks / Trade-offs

- [Un titre change après une correction] → c'est la règle de tout le classement. Figer un titre demanderait une table ; à décider avant d'ouvrir l'app à des inconnus.
- [Changer un jour la règle des points changerait les anciens champions] → il faudra garder une copie des saisons finies avant tout changement de cette règle. À écrire à côté des réglages, dans `docs/architecture.md`.
- [Lire les anciennes saisons rejoue toutes les parties] → c'est le même calcul que le classement, mesuré à 5,7 ms pour 1 000 parties. La tâche 4.2 mesure ce que les saisons y ajoutent.
- [Un groupe qui s'arrête un an reprend en saison 6] → les saisons vides ne s'affichent pas parmi les saisons finies.

## Migration Plan

Rien à migrer : aucune table ne change et le serveur n'est pas en ligne. Revenir en arrière consiste à retirer le fichier partagé, le champ `season` et la seconde adresse.
