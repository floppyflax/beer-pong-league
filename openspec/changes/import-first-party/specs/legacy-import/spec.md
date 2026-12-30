## ADDED Requirements

### Requirement: Reprendre un événement ou une ligue en groupe
Le script SHALL transformer un événement ou une ligue de l'ancienne base en un groupe, avec ses joueurs inscrits et ses matchs confirmés. Il SHALL garder la date de chaque match.

#### Scenario: Une soirée de quatre joueurs
- **WHEN** l'événement a quatre joueurs et deux matchs confirmés
- **THEN** le groupe a quatre joueurs sans l'app et deux parties de beer pong
- **AND** l'équipe au score le plus haut est à la place 1 de chaque partie

#### Scenario: Une ligue
- **WHEN** on reprend une ligue dont certains matchs ont été joués pendant un événement
- **THEN** le groupe a tous les matchs rattachés à cette ligue, et aucun autre

#### Scenario: Joueur qui n'est plus inscrit
- **WHEN** un match repris cite un joueur connu de la copie, mais pas inscrit à cet événement ou à cette ligue
- **THEN** ce joueur est ajouté au groupe
- **AND** le résumé le signale

#### Scenario: Une personne dans les deux groupes
- **WHEN** une personne est inscrite à la soirée et à la ligue reprises
- **THEN** elle est un joueur distinct dans chaque groupe

#### Scenario: Match refusé
- **WHEN** un match de l'événement a été refusé
- **THEN** il n'est pas repris
- **AND** le résumé le compte parmi les matchs écartés

#### Scenario: Match à égalité
- **WHEN** un match confirmé a le même score des deux côtés
- **THEN** il n'est pas repris
- **AND** le résumé le compte parmi les matchs écartés

### Requirement: Garder des noms différents
Le script SHALL donner un nom différent à chaque joueur du groupe, avec la règle de comparaison des groupes, et SHALL signaler chaque nom changé.

#### Scenario: Deux joueurs du même nom
- **WHEN** l'événement a deux joueurs nommés « Alex »
- **THEN** le groupe a « Alex » et « Alex 2 »
- **AND** le résumé signale ce changement

### Requirement: Ne reprendre aucune donnée de contact
Le fichier produit et le résumé SHALL NOT contenir d'email, de téléphone ni d'identifiant de connexion.

#### Scenario: Joueur qui avait un compte
- **WHEN** un joueur avait un compte avec un email
- **THEN** il est repris comme un joueur sans l'app, sous son seul nom

### Requirement: Reprendre deux fois sans doublon
La reprise SHALL donner le même groupe quand elle est lancée plusieurs fois.

#### Scenario: Reprise relancée
- **WHEN** le même fichier est envoyé deux fois
- **THEN** le nombre de joueurs et de parties ne change pas à la seconde fois

### Requirement: Refuser une copie incomplète
Le script SHALL s'arrêter sans rien écrire quand le nombre de lignes d'une table ne correspond pas à celui annoncé, ou quand un match a des équipes impossibles au beer pong, un joueur en double ou un joueur inconnu de la copie.

#### Scenario: Fichier coupé
- **WHEN** la copie annonce 83 matchs et en contient 80
- **THEN** le script s'arrête et nomme la table en cause
