# groups Specification

## Purpose
Réunir une bande d'amis, avec ou sans l'app, autour des jeux qu'elle veut classer.

## Requirements

### Requirement: Créer un groupe
Le système SHALL créer un groupe à partir de son nom et du nom de joueur de la personne qui le crée. Cette personne SHALL devenir son premier joueur et son admin. Un nom de groupe, de joueur ou de jeu SHALL avoir de 1 à 40 caractères.

#### Scenario: Nouveau groupe
- **WHEN** Ana crée le groupe « Padel du mardi »
- **THEN** le groupe existe avec Ana comme seule joueuse et comme admin

#### Scenario: Nom absent ou trop long
- **WHEN** on crée un groupe avec un nom fait d'espaces, ou de 41 caractères
- **THEN** la création est refusée avec la raison « nom impossible »

### Requirement: Ajouter un joueur sans l'app
Le système SHALL permettre à tout membre d'ajouter un joueur par son seul nom. Deux joueurs d'un groupe SHALL avoir des noms différents, comparés sans majuscules, accents, espaces ni tirets.

#### Scenario: Un ami sans téléphone
- **WHEN** Ana ajoute « Bob », qui n'a pas l'app
- **THEN** Bob peut figurer dans une partie et dans le classement

#### Scenario: Nom déjà pris
- **WHEN** le groupe a déjà « Chloé » et qu'on ajoute « chloe »
- **THEN** l'ajout est refusé avec la raison « ce nom est déjà pris » et désigne la joueuse existante

### Requirement: Renommer un joueur
Le système SHALL permettre à tout membre de renommer un joueur sans l'app. Un joueur qui a l'app SHALL n'être renommé que par lui-même ou par l'admin.

#### Scenario: Faute de frappe
- **WHEN** Ana renomme « Bbo » en « Bob », qui n'a pas l'app
- **THEN** ses parties et ses points restent les siens, sous le nom « Bob »

#### Scenario: Renommer un autre membre
- **WHEN** Bob, qui n'est pas admin, renomme Ana
- **THEN** la demande est refusée avec la raison « réservé à l'admin »

### Requirement: Rejoindre par un lien
Le système SHALL donner à chaque groupe un lien privé, impossible à deviner. La personne qui l'ouvre SHALL pouvoir prendre la place d'un joueur sans l'app, ou entrer sous un nouveau nom.

#### Scenario: Bob installe l'app
- **WHEN** Bob, qui a déjà cinq parties dans le groupe, ouvre le lien et choisit « Bob »
- **THEN** il devient membre et retrouve ses cinq parties et ses points

#### Scenario: Nouvelle venue
- **WHEN** Eva ouvre le lien et entre sous le nom « Eva »
- **THEN** elle devient membre, sans aucune partie

#### Scenario: Ce que montre le lien
- **WHEN** une personne ouvre le lien sans avoir encore rejoint le groupe
- **THEN** elle voit le nom du groupe et les noms des joueurs sans l'app
- **AND** elle ne voit ni les parties, ni le classement

#### Scenario: Place déjà prise
- **WHEN** deux personnes choisissent « Bob » en même temps
- **THEN** la première devient Bob et la seconde est refusée avec la raison « place déjà prise »

#### Scenario: Déjà membre
- **WHEN** Ana ouvre le lien d'un groupe dont elle est déjà membre
- **THEN** elle arrive dans le groupe, sans créer de second joueur

#### Scenario: Lien inconnu ou remplacé
- **WHEN** on ouvre un lien qui n'existe pas, ou que l'admin a remplacé
- **THEN** l'entrée est refusée avec la raison « lien invalide »

### Requirement: Administrer un groupe
Le système SHALL réserver à l'admin le remplacement du lien et la libération d'une place. Libérer une place SHALL retirer l'accès du téléphone qui l'occupait et garder le joueur, ses parties et ses points.

#### Scenario: Téléphone changé
- **WHEN** l'admin libère la place de Bob, puis que Bob ouvre le lien sur son nouveau téléphone et choisit « Bob »
- **THEN** Bob retrouve son historique et son ancien téléphone n'a plus accès au groupe

#### Scenario: Lien trop partagé
- **WHEN** l'admin remplace le lien
- **THEN** l'ancien lien est refusé et les membres actuels gardent leur accès

#### Scenario: Membre sans ce droit
- **WHEN** un membre qui n'est pas admin remplace le lien ou libère une place
- **THEN** la demande est refusée avec la raison « réservé à l'admin »

#### Scenario: L'admin et sa propre place
- **WHEN** l'admin libère sa propre place
- **THEN** la demande est refusée, pour que le groupe garde toujours un admin

### Requirement: Un groupe est privé
Le système SHALL montrer un groupe à ses seuls membres. Il SHALL répondre de la même façon pour un groupe interdit et pour un groupe qui n'existe pas.

#### Scenario: Personne extérieure
- **WHEN** une personne qui n'est pas membre demande les joueurs, les jeux, les parties ou le classement d'un groupe
- **THEN** chaque demande est refusée avec la raison « groupe inconnu »

#### Scenario: Écrire dans un autre groupe
- **WHEN** une personne extérieure ajoute un joueur, un jeu ou une partie
- **THEN** la demande est refusée avec la raison « groupe inconnu » et rien n'est enregistré

#### Scenario: Mes groupes
- **WHEN** Ana demande ses groupes
- **THEN** elle reçoit ceux dont elle est membre, et aucun autre

### Requirement: Créer un jeu dans un groupe
Le système SHALL permettre à tout membre de créer un jeu, avec les règles de `game-catalog`. Ce jeu SHALL n'exister que dans son groupe.

#### Scenario: Un jeu inventé
- **WHEN** Ana crée « Lancer de tongs », où le plus haut score gagne
- **THEN** tous les membres du groupe peuvent y saisir une partie
- **AND** un autre groupe ne le voit pas

#### Scenario: Le même jeu créé deux fois
- **WHEN** deux membres créent « Baby-foot » et « baby foot » en même temps
- **THEN** un seul jeu existe et le second membre reçoit la raison « ce jeu existe déjà »
