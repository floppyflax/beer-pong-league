# game-results Specification

## Purpose
Transformer ce que les joueurs saisissent, différent pour chaque jeu, en un résultat commun : des camps classés par place.

## Requirements

### Requirement: Une partie est une liste de camps classés
Le système SHALL représenter toute partie par des camps, chacun avec ses joueurs et sa place. La place d'un camp SHALL être 1 plus le nombre de camps qui ont fini devant lui. Des camps à égalité SHALL avoir la même place.

#### Scenario: Beer pong en 2 contre 2
- **WHEN** Ana et Bob battent Chloé et Dan
- **THEN** le camp d'Ana et Bob est à la place 1 et celui de Chloé et Dan à la place 2

#### Scenario: Ex æquo en tête
- **WHEN** quatre joueurs finissent une partie et que les deux premiers sont à égalité
- **THEN** les places sont 1, 1, 3 et 4

### Requirement: Saisie en gobelets restants
Le système SHALL accepter, pour le beer pong, le camp vainqueur et son nombre de gobelets restants, de 1 à 10.

#### Scenario: Victoire avec trois gobelets restants
- **WHEN** on saisit le vainqueur et 3 gobelets restants
- **THEN** le vainqueur est à la place 1 et le perdant à la place 2
- **AND** les 3 gobelets sont conservés pour l'affichage

#### Scenario: Nombre de gobelets impossible
- **WHEN** on saisit 0 ou 11 gobelets restants
- **THEN** la partie est refusée avec la raison « nombre de gobelets impossible »

### Requirement: Saisie en sets
Le système SHALL accepter, pour le padel, le score de chaque set. Le camp qui a gagné le plus de sets SHALL être à la place 1.

#### Scenario: Victoire en trois sets
- **WHEN** on saisit 6-4, 3-6, 6-2
- **THEN** le premier camp est à la place 1 et le second à la place 2
- **AND** le score des trois sets est conservé pour l'affichage

#### Scenario: Un set partout
- **WHEN** le créneau se termine et qu'on saisit 6-4, 3-6
- **THEN** les deux camps sont à la place 1

#### Scenario: Set à égalité ou aucun set
- **WHEN** on saisit un set à 5-5, ou aucun set
- **THEN** la partie est refusée avec la raison « score de set impossible »

### Requirement: Saisie en score
Le système SHALL accepter, pour les jeux de société et les jeux créés par un groupe, un score par camp. La fiche du jeu SHALL dire si le plus haut ou le plus bas score gagne. Le score SHALL pouvoir avoir des décimales. Deux scores égaux SHALL donner la même place.

#### Scenario: Le plus haut score gagne
- **WHEN** on saisit une partie de bowling avec 142, 118 et 118
- **THEN** les places sont 1, 2 et 2
- **AND** les trois scores sont conservés pour l'affichage

#### Scenario: Le plus bas score gagne
- **WHEN** on saisit une course avec 41,2 secondes pour Ana et 39,8 pour Bob
- **THEN** Bob est à la place 1 et Ana à la place 2

#### Scenario: Score manquant
- **WHEN** un camp n'a pas de score
- **THEN** la partie est refusée avec la raison « score manquant »

### Requirement: Saisie par ordre d'arrivée
Le système SHALL accepter, pour les jeux de société et les jeux créés par un groupe, l'ordre d'arrivée des camps, avec des égalités possibles à toutes les places.

#### Scenario: Catan à quatre
- **WHEN** on saisit l'ordre Ana, Bob, Chloé, Dan
- **THEN** leurs places sont 1, 2, 3 et 4

#### Scenario: Rang manquant
- **WHEN** un camp n'a pas de rang
- **THEN** la partie est refusée avec la raison « rang manquant »

### Requirement: Saisie du vainqueur seul
Le système SHALL accepter, pour les jeux de société et les jeux créés par un groupe, un seul camp vainqueur. Tous les autres camps SHALL être à égalité derrière lui.

#### Scenario: On ne connaît que le vainqueur
- **WHEN** Ana gagne une partie à quatre et que personne n'a noté la suite
- **THEN** Ana est à la place 1 et les trois autres à la place 2

#### Scenario: Vainqueur manquant
- **WHEN** aucun vainqueur n'est choisi, au beer pong ou dans un jeu de société
- **THEN** la partie est refusée avec la raison « vainqueur manquant »

### Requirement: Une partie impossible est refusée
Le système SHALL refuser une partie qui ne respecte pas la fiche du jeu, ou dans laquelle un joueur apparaît deux fois. Le refus SHALL donner une raison que l'écran peut traduire en message clair.

#### Scenario: Le même joueur dans deux camps
- **WHEN** Ana figure dans les deux camps
- **THEN** la partie est refusée avec la raison « joueur en double »

#### Scenario: Padel à trois
- **WHEN** on saisit un padel avec un camp de deux joueurs et un camp d'un joueur
- **THEN** la partie est refusée avec la raison « nombre de joueurs impossible »

#### Scenario: Façon de saisir interdite
- **WHEN** on saisit un beer pong par ordre d'arrivée
- **THEN** la partie est refusée avec la raison « saisie impossible pour ce jeu »

#### Scenario: Un seul camp
- **WHEN** on saisit une partie avec un seul camp
- **THEN** la partie est refusée avec la raison « nombre de camps impossible »
