# game-catalog Specification

## Purpose
Décrire chaque jeu dans une fiche, prête à l'emploi ou créée par un groupe, pour que des amis puissent se classer sur n'importe quoi sans toucher au calcul.

## Requirements

### Requirement: Des jeux prêts à l'emploi
Le système SHALL fournir une fiche pour le beer pong, le padel et les jeux de société. Une fiche SHALL donner le nom du jeu, le nombre de camps, le nombre de joueurs par camp, les façons de saisir un résultat, le vocabulaire et le nom du thème.

#### Scenario: Limites de chaque jeu
- **WHEN** on lit les fiches prêtes à l'emploi
- **THEN** le beer pong accepte 2 camps de 1 à 3 joueurs
- **AND** le padel accepte 2 camps de 2 joueurs
- **AND** les jeux de société acceptent de 2 à 8 camps, seuls ou en équipe

#### Scenario: Jeu inconnu
- **WHEN** on demande la fiche d'un jeu qui n'existe pas
- **THEN** le système répond que ce jeu est inconnu, sans en choisir un autre à la place

#### Scenario: Jeu de société sans titre
- **WHEN** on saisit une partie de jeu de société sans donner le titre du jeu
- **THEN** la partie est acceptée

### Requirement: Un groupe crée le jeu qu'il veut
Le système SHALL permettre à un groupe de créer un jeu à partir d'un nom et d'une façon de désigner le vainqueur : le vainqueur seul, l'ordre d'arrivée, le plus haut score ou le plus bas score. Tout le reste SHALL avoir une valeur par défaut : de 2 à 16 camps, de 1 à 8 joueurs par camp, vocabulaire et thème neutres.

#### Scenario: Un jeu inventé
- **WHEN** un groupe crée « Lancer de tongs », où le plus haut score gagne
- **THEN** une partie de lancer de tongs peut être saisie et classée comme une partie de beer pong

#### Scenario: Scores non notés
- **WHEN** un groupe a créé un jeu au plus haut score et que personne n'a noté les scores d'une partie
- **THEN** la partie peut être saisie par ordre d'arrivée ou avec le vainqueur seul

#### Scenario: Nom manquant
- **WHEN** un groupe crée un jeu sans nom, ou avec un nom fait d'espaces ou de tirets
- **THEN** la création est refusée avec la raison « nom du jeu manquant »

#### Scenario: Jeu déjà présent dans le groupe
- **WHEN** un groupe a déjà « Baby-foot » et crée « baby foot » ou « BABYFOOT »
- **THEN** la création est refusée avec la raison « ce jeu existe déjà » et désigne le jeu existant

#### Scenario: Jeu déjà prêt à l'emploi
- **WHEN** un groupe crée un jeu nommé « Padel »
- **THEN** la création est refusée avec la raison « ce jeu existe déjà » et désigne la fiche du padel

### Requirement: Un jeu de plus ne change pas le classement
Le système SHALL classer un nouveau jeu à partir de sa seule fiche, qu'il soit prêt à l'emploi ou créé par un groupe.

#### Scenario: Même calcul pour tous
- **WHEN** deux joueurs à 1000 points s'affrontent au beer pong, et deux autres au lancer de tongs
- **THEN** les deux vainqueurs gagnent le même nombre de points
