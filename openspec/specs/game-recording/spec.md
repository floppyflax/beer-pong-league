# game-recording Specification

## Purpose
Garder les parties d'un groupe et en tirer un classement que tous les téléphones voient à l'identique.

## Requirements

### Requirement: Saisir une partie
Le système SHALL permettre à tout membre de saisir une partie du groupe, même s'il n'y a pas joué. La partie SHALL compter aussitôt. Le serveur SHALL calculer lui-même les places, avec les règles de `game-results`.

#### Scenario: Un set de padel
- **WHEN** Ana saisit un padel où Ana et Bob battent Chloé et Dan 6-4
- **THEN** la partie apparaît dans l'historique avec son score
- **AND** le classement du padel donne +16 à Ana et Bob, et -16 à Chloé et Dan

#### Scenario: Un seul téléphone pour toute la bande
- **WHEN** Ana saisit une partie entre Bob, Chloé, Dan et Eva, qui n'ont pas l'app
- **THEN** la partie est acceptée et compte pour les quatre joueurs

#### Scenario: Partie impossible
- **WHEN** on saisit une partie que la fiche du jeu interdit
- **THEN** elle est refusée avec la raison donnée par `game-results` et rien n'est enregistré

#### Scenario: Joueur d'un autre groupe
- **WHEN** une partie contient un joueur qui n'est pas dans le groupe
- **THEN** elle est refusée avec la raison « joueur inconnu »

#### Scenario: Jeu inconnu
- **WHEN** on saisit une partie d'un jeu que ni l'app ni le groupe ne connaît
- **THEN** elle est refusée avec la raison « jeu inconnu »

#### Scenario: Points envoyés par le téléphone
- **WHEN** une demande contient des places ou des points déjà calculés
- **THEN** le serveur les ignore et garde son propre calcul

### Requirement: Recevoir une partie en retard ou deux fois
Le système SHALL classer une partie à l'heure où elle a été jouée, pas à celle où elle est reçue. Il SHALL compter une seule fois une partie envoyée plusieurs fois.

#### Scenario: Réseau coupé pendant l'envoi
- **WHEN** le téléphone envoie deux fois la même partie, faute d'avoir reçu la première réponse
- **THEN** l'historique et le classement ne la comptent qu'une fois

#### Scenario: Partie reçue après une autre
- **WHEN** une partie jouée à 19 h arrive après une partie jouée à 20 h
- **THEN** le classement est celui qu'on aurait eu en les recevant dans l'ordre

#### Scenario: Envoi répété après une correction
- **WHEN** le téléphone renvoie une partie que l'admin a corrigée ou retirée entre-temps
- **THEN** la correction ou le retrait reste en place

#### Scenario: Horloge déréglée
- **WHEN** une partie arrive sans date, ou avec une date à plus d'un jour dans le futur
- **THEN** elle est refusée avec la raison « date impossible »

### Requirement: Corriger ou retirer une partie
Le système SHALL permettre à l'auteur d'une partie et à l'admin de la corriger ou de la retirer. Une partie retirée SHALL disparaître de l'historique et du classement, et pouvoir être rétablie.

#### Scenario: Score mal saisi
- **WHEN** Ana remplace 6-4 par 4-6 dans une partie qu'elle a saisie
- **THEN** le classement est celui qu'on aurait eu avec 4-6 dès le départ

#### Scenario: Partie retirée puis rétablie
- **WHEN** l'admin retire une partie, puis la rétablit
- **THEN** le classement revient à ce qu'il était avant le retrait

#### Scenario: Ni auteur, ni admin
- **WHEN** un membre corrige ou retire une partie saisie par une autre personne, sans être admin
- **THEN** la demande est refusée avec la raison « réservé à l'auteur ou à l'admin »

### Requirement: Lire l'historique
Le système SHALL donner les parties d'un groupe de la plus récente à la plus ancienne, 50 à la fois, avec leur jeu, leurs joueurs, leur score et la personne qui les a saisies.

#### Scenario: Plus de 50 parties
- **WHEN** un groupe a 60 parties
- **THEN** la première demande en donne 50 et la suivante les 10 plus anciennes

#### Scenario: Un seul jeu
- **WHEN** on demande l'historique du padel
- **THEN** il ne contient que des parties de padel

### Requirement: Lire le classement
Le système SHALL calculer le classement d'un jeu sur le serveur, avec les règles de `group-rankings`, à partir de toutes les parties du groupe à ce jeu.

#### Scenario: Le même classement pour tous
- **WHEN** Ana et Bob demandent le classement du padel au même moment
- **THEN** ils reçoivent les mêmes positions et les mêmes points

#### Scenario: Deux téléphones saisissent en même temps
- **WHEN** deux membres saisissent chacun une partie au même instant
- **THEN** les deux parties comptent dans le classement

#### Scenario: Un seul titre de jeu de société
- **WHEN** on demande le classement des jeux de société pour « Catan »
- **THEN** seules les parties de Catan comptent

#### Scenario: De quoi montrer les points en jeu
- **WHEN** l'app reçoit le classement d'un jeu
- **THEN** elle a, pour chaque joueur, ses points et son nombre de parties
- **AND** `pointChanges` lui suffit pour afficher ce que chacun gagnerait ou perdrait à la prochaine partie

#### Scenario: Jeu sans partie
- **WHEN** on demande le classement d'un jeu auquel le groupe n'a jamais joué
- **THEN** il est vide, sans erreur
