# group-rankings Specification

## Purpose
Donner le classement d'un groupe d'amis ou d'une soirée pour un jeu, recalculé à partir des parties jouées, avec les mêmes règles de points pour tous les jeux.

## Requirements

### Requirement: Un classement par jeu
Le système SHALL calculer un classement séparé pour chaque jeu d'un groupe. Une partie SHALL ne compter que dans le classement de son jeu.

#### Scenario: Deux jeux dans le même groupe
- **WHEN** un groupe a joué trois parties de beer pong et deux de padel
- **THEN** le classement beer pong est calculé sur trois parties et celui du padel sur deux
- **AND** un joueur qui n'a joué qu'au beer pong n'apparaît pas dans le classement padel

#### Scenario: Deux jeux créés par le groupe
- **WHEN** un groupe a créé « Baby-foot » et « Lancer de tongs » et joué aux deux
- **THEN** chacun a son propre classement

#### Scenario: Jeux de société, ensemble ou par titre
- **WHEN** un groupe a joué trois parties de Catan et deux de Uno
- **THEN** le classement jeux de société compte les cinq parties
- **AND** le même classement filtré sur « Catan » n'en compte que trois, même si une partie a été saisie sous « catan »

### Requirement: Points d'une partie
Le système SHALL faire partir chaque joueur à 1000 points dans chaque classement. Il SHALL comparer chaque camp à chacun des autres camps, faire la moyenne de ces comparaisons, puis arrondir au point près. La force d'un camp SHALL être la moyenne des points de ses joueurs.

#### Scenario: Deux camps de même force dans un groupe
- **WHEN** deux joueurs à 1000 points, avec moins de 20 parties chacun, s'affrontent
- **THEN** le vainqueur gagne 16 points et le perdant en perd 16

#### Scenario: Quatre joueurs de même force dans un groupe
- **WHEN** quatre joueurs à 1000 points, avec moins de 20 parties chacun, finissent 1, 2, 3 et 4
- **THEN** ils font +16, +5, -5 et -16

#### Scenario: Douze joueurs de même force dans un groupe
- **WHEN** douze joueurs à 1000 points, avec moins de 20 parties chacun, finissent de 1 à 12
- **THEN** le premier gagne 16 points et le dernier en perd 16, comme à deux

#### Scenario: Victoire surprise
- **WHEN** un joueur à 900 points en bat un à 1100, tous deux avec moins de 20 parties
- **THEN** le vainqueur gagne 24 points et le perdant en perd 24

#### Scenario: Match nul entre joueurs de force différente
- **WHEN** un joueur à 900 points fait match nul avec un joueur à 1100, tous deux avec moins de 20 parties
- **THEN** le premier gagne 8 points et le second en perd 8

#### Scenario: Vainqueur seul connu
- **WHEN** quatre joueurs à 1000 points jouent et que seul le vainqueur est connu
- **THEN** il gagne 16 points et chacun des trois autres en perd 5

### Requirement: Rythme du groupe et rythme de la soirée
Le système SHALL mettre 32 points en jeu par partie dans le classement d'un groupe, puis 16 à partir de la 21e partie du joueur dans ce classement. Il SHALL mettre 64 points en jeu dans le classement d'une soirée, quel que soit le nombre de parties.

#### Scenario: Joueur confirmé
- **WHEN** deux joueurs à 1000 points, avec 20 parties chacun dans ce classement, s'affrontent
- **THEN** le vainqueur gagne 8 points et le perdant en perd 8

#### Scenario: La même partie dans la soirée et dans le groupe
- **WHEN** deux nouveaux joueurs s'affrontent pendant une soirée
- **THEN** le vainqueur gagne 32 points dans le classement de la soirée et 16 dans celui du groupe

#### Scenario: Une soirée repart de zéro
- **WHEN** un joueur à 1200 points dans le groupe commence une nouvelle soirée
- **THEN** il part à 1000 points dans le classement de cette soirée

### Requirement: Mêmes points qu'aujourd'hui à deux camps
Pour une partie à deux camps avec un vainqueur, le système SHALL donner exactement les mêmes points que le calcul du site actuel.

#### Scenario: Rejouer une suite de matchs à deux équipes
- **WHEN** on rejoue la même suite de matchs de 1 à 3 joueurs par équipe avec l'ancien calcul et avec le nouveau
- **THEN** chaque joueur a les mêmes points après chaque match, en ligue comme en événement

### Requirement: Le classement vient toujours des parties
Le système SHALL calculer le classement à partir de la liste des parties, dans l'ordre où elles ont été jouées. Le résultat SHALL être le même quel que soit l'ordre dans lequel la liste est fournie.

#### Scenario: Corriger une partie ancienne
- **WHEN** on corrige le vainqueur de la première partie d'une série de dix
- **THEN** le classement est celui qu'on aurait eu si le bon vainqueur avait été saisi dès le départ

#### Scenario: Retirer une partie
- **WHEN** on retire une partie de la liste
- **THEN** le classement est celui qu'on aurait eu sans elle

#### Scenario: Parties dans le désordre
- **WHEN** on fournit les mêmes parties dans un autre ordre
- **THEN** le classement est identique, même si deux parties ont la même heure

### Requirement: Seules les parties confirmées comptent
Le système SHALL ignorer dans le classement les parties en attente de validation et les parties refusées.

#### Scenario: Partie en attente
- **WHEN** un groupe a deux parties confirmées et une en attente
- **THEN** le classement est calculé sur les deux parties confirmées

### Requirement: Ce que montre un classement
Pour chaque joueur, le système SHALL donner sa position, ses points, son nombre de parties, son nombre de victoires et les points gagnés ou perdus à chaque partie. Une victoire SHALL être une partie finie seul camp à la place 1.

#### Scenario: Deux joueurs aux mêmes points
- **WHEN** les deux meilleurs joueurs ont le même nombre de points
- **THEN** ils sont tous les deux premiers et le suivant est troisième

#### Scenario: Match nul et victoires
- **WHEN** un joueur a gagné deux parties et fait un match nul
- **THEN** il a trois parties et deux victoires

#### Scenario: Aucune partie
- **WHEN** un groupe n'a encore joué aucune partie de padel
- **THEN** le classement padel est vide, sans erreur
