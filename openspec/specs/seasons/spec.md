# seasons Specification

## Purpose
Donner à un groupe un titre à reprendre tous les trois mois, sans effacer le niveau de chacun.

## Requirements

### Requirement: Un calendrier par groupe
Le système SHALL découper la vie d'un groupe en saisons numérotées, les mêmes pour tous ses jeux. La première SHALL commencer à la création du groupe et finir avec le troisième mois qui suit celui de la création. Chaque saison suivante SHALL durer trois mois entiers et s'ouvrir sans intervention de personne. Le passage d'une saison à l'autre SHALL avoir lieu le premier jour du mois à 4 h, heure universelle.

#### Scenario: Première saison
- **WHEN** un groupe est créé le 23 décembre 2026
- **THEN** sa saison 1 va jusqu'à la nuit du 31 mars au 1er avril 2027

#### Scenario: Groupe créé en début de mois
- **WHEN** un groupe est créé le 1er janvier 2027 à 10 h
- **THEN** sa saison 1 va jusqu'à la nuit du 30 avril au 1er mai 2027

#### Scenario: Saison suivante
- **WHEN** le groupe créé le 23 décembre 2026 ouvre l'app le 2 avril 2027
- **THEN** la saison 2 est en cours et finit dans la nuit du 30 juin au 1er juillet, sans que personne l'ait lancée

#### Scenario: Séance qui passe minuit
- **WHEN** ce groupe joue un set le 31 mars à 23 h 30 et un autre le 1er avril à 0 h 30, heure de Lisbonne
- **THEN** les deux sets comptent pour la saison 1

#### Scenario: Partie jouée avant la création du groupe
- **WHEN** ce groupe saisit une partie jouée le 1er octobre 2026
- **THEN** elle compte pour la saison 1

### Requirement: Les points de la saison
Le système SHALL calculer, pour chaque jeu, les points de saison d'un joueur : la somme des points gagnés et perdus dans le classement du groupe pendant la saison. Ils SHALL repartir de zéro à chaque saison. Le niveau du joueur SHALL ne pas changer au passage d'une saison à l'autre.

#### Scenario: Une première saison
- **WHEN** au padel, pendant la saison 1, Ana gagne un set avec Bob, puis un avec Chloé, puis un avec Dan, contre les deux autres à chaque fois
- **THEN** les points de la saison 1 sont +48 pour Ana, et -16 pour Bob, Chloé et Dan

#### Scenario: Le compteur repart, le niveau reste
- **WHEN** en saison 2, Dan et Bob battent Ana et Chloé, puis Dan et Ana battent Bob et Chloé
- **THEN** les points de la saison 2 sont +32 pour Dan, +2 pour Bob, -2 pour Ana et -32 pour Chloé
- **AND** les niveaux sont 1046 pour Ana, 1016 pour Dan, 986 pour Bob et 952 pour Chloé

#### Scenario: Deux jeux
- **WHEN** le groupe joue au padel et au beer pong pendant la même saison
- **THEN** chaque jeu a ses propres points de saison

#### Scenario: Joueur absent de la saison
- **WHEN** Bob n'a joué aucune partie de padel pendant la saison 2
- **THEN** il n'apparaît pas dans la saison 2 du padel et garde sa place au classement par niveau

### Requirement: Le champion
Le système SHALL désigner comme champion d'un jeu le joueur classé qui a le plus de points quand la saison finit. Des joueurs aux mêmes points SHALL partager la même place, donc le titre.

#### Scenario: Le plus fort n'est pas toujours champion
- **WHEN** la saison 2 finit avec Dan à +32 et Ana à -2, alors qu'Ana a le meilleur niveau
- **THEN** Dan est champion de la saison 2

#### Scenario: Saison en cours
- **WHEN** Dan est premier de la saison 2 le 15 juin
- **THEN** il est en tête, et la saison 2 n'est pas encore dans la liste des saisons finies

#### Scenario: Égalité en tête
- **WHEN** une saison finit avec Ana et Bob à +16, premiers tous les deux
- **THEN** ils sont champions tous les deux et le joueur suivant est troisième

#### Scenario: Saison sans partie
- **WHEN** le groupe n'a joué aucune partie de padel pendant la saison 3, puis reprend en saison 4
- **THEN** la saison 3 n'a pas de champion et ne figure pas parmi les saisons finies du padel
- **AND** la saison en cours garde le numéro 4

### Requirement: Un nouveau venu est hors classement
Le système SHALL montrer les points de saison d'un joueur sans lui donner de place, pendant la saison où il joue à ce jeu pour la première fois dans le groupe. Cette règle SHALL ne pas s'appliquer à la saison où le groupe joue à ce jeu pour la première fois.

#### Scenario: Eva arrive en saison 2
- **WHEN** Eva joue son premier padel en saison 2 et finit avec plus de points que tous les autres
- **THEN** elle apparaît en haut de la liste avec ses points, sans place
- **AND** le joueur suivant est premier, donc champion

#### Scenario: La saison d'après
- **WHEN** Eva joue de nouveau au padel en saison 3
- **THEN** elle a une place comme les autres et peut être championne

#### Scenario: Tout le monde débute
- **WHEN** le groupe joue au padel pour la première fois en saison 1
- **THEN** tous les joueurs ont une place, même ceux qui arrivent à la fin de la saison

#### Scenario: Nouveau jeu dans un ancien groupe
- **WHEN** le groupe crée « Fléchettes » et y joue pour la première fois en saison 2
- **THEN** tous ceux qui y jouent en saison 2 ont une place

#### Scenario: Ancien au padel, nouveau aux fléchettes
- **WHEN** Bob, qui joue au padel depuis la saison 1, joue ses premières fléchettes en saison 3, un jeu lancé en saison 2
- **THEN** il est classé au padel et hors classement aux fléchettes

#### Scenario: Que des nouveaux venus
- **WHEN** une saison finit sans qu'aucun joueur classé y ait joué
- **THEN** elle n'a pas de champion

### Requirement: Les saisons viennent toujours des parties
Le système SHALL calculer les saisons, passées comprises, à partir des parties du groupe et de l'heure où elles ont été jouées.

#### Scenario: Partie reçue après la fin
- **WHEN** une partie jouée le 31 mars au soir arrive le 2 avril, faute de réseau
- **THEN** elle compte pour la saison 1, dont le champion est celui qu'on aurait eu en la recevant à l'heure

#### Scenario: Corriger une partie d'une saison finie
- **WHEN** on corrige le vainqueur d'une partie de la saison 1 pendant la saison 2
- **THEN** le champion de la saison 1 et les points de la saison 2 sont ceux qu'on aurait eus si le bon vainqueur avait été saisi dès le départ

### Requirement: Lire la saison en cours
Le système SHALL donner, avec le classement d'un jeu, le numéro de la saison en cours, ses dates de début et de fin, et les points de saison de chaque joueur, du plus haut au plus bas.

#### Scenario: Niveau et saison ensemble
- **WHEN** l'app demande le classement du padel
- **THEN** une seule réponse lui donne le niveau de chacun, les points de la saison et la date de fin

#### Scenario: Une saison qui vient de s'ouvrir
- **WHEN** l'app demande le classement du padel le 2 avril, avant la première partie de la saison 2
- **THEN** la saison 2 est vide, sans erreur, et le classement par niveau est complet

#### Scenario: Un seul titre de jeu de société
- **WHEN** l'app demande le classement des jeux de société pour « Catan »
- **THEN** les points de la saison ne comptent que les parties de Catan

### Requirement: Lire les saisons finies
Le système SHALL donner aux membres du groupe les saisons finies d'un jeu, de la plus récente à la plus ancienne, avec leurs dates et le classement complet de chacune.

#### Scenario: Deux saisons finies
- **WHEN** on demande les saisons du padel en saison 3
- **THEN** on reçoit la saison 2, puis la saison 1, chacune avec ses joueurs, leurs points et leur place

#### Scenario: Première saison en cours
- **WHEN** on demande les saisons du padel pendant la saison 1
- **THEN** la liste est vide, sans erreur

#### Scenario: Jeu inconnu
- **WHEN** on demande les saisons d'un jeu que ni l'app ni le groupe ne connaît
- **THEN** la demande est refusée avec la raison « jeu inconnu »

#### Scenario: Personne extérieure
- **WHEN** une personne qui n'est pas membre demande les saisons d'un groupe
- **THEN** la demande est refusée avec la raison « groupe inconnu »
