## Purpose

Décrire chaque jeu dans une fiche, pour que la saisie, le vocabulaire et le thème changent d'un jeu à l'autre sans toucher au classement.

## ADDED Requirements

### Requirement: Chaque jeu a une fiche
Le système SHALL décrire chaque jeu par une fiche qui donne son nom, le nombre de camps, le nombre de joueurs par camp, les façons de saisir un résultat, le vocabulaire et le nom du thème.

#### Scenario: Les quatre jeux de départ
- **WHEN** on demande la liste des jeux
- **THEN** elle contient beer pong, padel, jeux de société et autre jeu

#### Scenario: Limites de chaque jeu
- **WHEN** on lit les fiches
- **THEN** le beer pong accepte 2 camps de 1 à 3 joueurs
- **AND** le padel accepte 2 camps de 2 joueurs
- **AND** les jeux de société et autre jeu acceptent de 2 à 8 camps, seuls ou en équipe

#### Scenario: Jeu inconnu
- **WHEN** on demande la fiche d'un jeu qui n'existe pas
- **THEN** le système répond que ce jeu est inconnu, sans en choisir un autre à la place

### Requirement: Ajouter un jeu ne change pas le classement
Le système SHALL accepter un nouveau jeu par l'ajout de sa seule fiche, tant que ce jeu utilise une façon de saisir déjà connue.

#### Scenario: Une fiche de plus
- **WHEN** on ajoute une fiche « fléchettes » à deux camps, avec saisie du vainqueur seul
- **THEN** une partie de fléchettes peut être saisie et classée
- **AND** le calcul du classement n'a pas été modifié

### Requirement: Autre jeu porte un nom
Le système SHALL demander le nom du jeu pour une partie de type « autre jeu ». Pour un jeu de société, le titre SHALL rester facultatif.

#### Scenario: Autre jeu sans nom
- **WHEN** on saisit une partie « autre jeu » sans nom, ou avec un nom fait d'espaces
- **THEN** la partie est refusée avec la raison « nom du jeu manquant »

#### Scenario: Jeu de société sans titre
- **WHEN** on saisit une partie de jeu de société sans titre
- **THEN** la partie est acceptée
