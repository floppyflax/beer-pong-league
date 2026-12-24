# device-session Specification

## Purpose
Reconnaître une personne d'une ouverture de l'app à l'autre, sans lui demander de compte.

## Requirements

### Requirement: Jouer sans créer de compte
Le système SHALL donner une identité à l'app au premier lancement, sans demander ni email, ni mot de passe, ni nom. Cette identité SHALL rester valable tant que l'app est ouverte au moins une fois par an.

#### Scenario: Premier lancement
- **WHEN** une personne ouvre l'app pour la première fois
- **THEN** elle peut créer un groupe ou en rejoindre un sans rien saisir sur elle-même

#### Scenario: Retour après deux mois
- **WHEN** une personne rouvre l'app deux mois après sa dernière partie
- **THEN** elle retrouve ses groupes, sans se reconnecter

#### Scenario: Deux téléphones
- **WHEN** deux personnes ouvrent l'app chacune sur son téléphone
- **THEN** elles ont deux identités différentes et aucune ne voit les groupes de l'autre

### Requirement: Rien sans identité
Le système SHALL refuser toute lecture et toute écriture à une demande sans identité valable.

#### Scenario: Demande sans identité
- **WHEN** une demande arrive sans identité, ou avec une identité inventée
- **THEN** elle est refusée avec la raison « non connecté »
- **AND** la réponse ne contient aucune donnée de groupe
