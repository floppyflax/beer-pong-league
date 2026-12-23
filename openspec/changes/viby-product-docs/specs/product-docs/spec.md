## ADDED Requirements

### Requirement: Le dossier des Résultats

Le repo MUST avoir `docs/product/outcomes/`, avec au moins un Résultat, écrit par une carte « 🎯 STRAT ».

#### Scenario: la vue Product

- **WHEN** Viby publie l'Artefact du repo
- **THEN** elle montre au moins un Résultat

### Requirement: Le dossier des Problèmes

Le repo MUST avoir `docs/product/problems/`, avec un `README.md` qui dit ce qu'est un Problème et la forme de son
en-tête.

#### Scenario: écrire un Problème

- **WHEN** une carte de Viby écrit un Problème
- **THEN** elle l'écrit sous `docs/product/problems/`, sans créer le dossier

### Requirement: Le dossier des Solutions

Le repo MUST avoir `docs/product/solutions/`, avec un `README.md` qui dit ce qu'est une Solution et la forme de son
en-tête.

#### Scenario: écrire une Solution

- **WHEN** une carte de Viby écrit une Solution
- **THEN** elle l'écrit sous `docs/product/solutions/`, sans créer le dossier

### Requirement: Le dossier des Retours

Le repo MUST avoir `docs/feedbacks/`, avec un `README.md` qui dit ce qu'est un Retour et la forme de son en-tête. Tant
que le repo est public, ce `README.md` MUST dire qu'un Retour ne s'y écrit qu'avec l'accord de la personne citée.

#### Scenario: noter un Retour

- **WHEN** Florian lance `/viby-feedback` dans le repo
- **THEN** le Retour s'écrit sous `docs/feedbacks/`

#### Scenario: le rappel du repo public

- **WHEN** quelqu'un ouvre `docs/feedbacks/README.md`
- **THEN** il lit que le repo est public et qu'il faut l'accord de la personne

### Requirement: Les specs OpenSpec du repo

Le repo MUST avoir `openspec/specs/`, avec une spec pour chaque capacité touchée par un change archivé.

#### Scenario: archiver un change

- **WHEN** une carte « 🧪 QA » archive un change
- **THEN** ses exigences rejoignent la spec de leur capacité sous `openspec/specs/`

### Requirement: Un dossier de changes à jour

Le repo MUST avoir `openspec/changes/` et `openspec/changes/archive/`. Un change fini MUST être archivé sous
`openspec/changes/archive/`, et MUST NOT rester parmi les changes en cours.

#### Scenario: un change fini

- **WHEN** toutes les tâches d'un change sont faites et vérifiées
- **THEN** le change est sous `openspec/changes/archive/`, et plus sous `openspec/changes/`

### Requirement: Chaque ancien plan a une place

Chaque ligne ouverte de l'ancienne roadmap et de l'ancienne liste de dettes MUST avoir une destination écrite : un
fichier de Viby, ou « déjà fait » avec sa preuve. Une ligne MUST NOT disparaître sans trace.

#### Scenario: retrouver un ancien plan

- **WHEN** quelqu'un cherche une ligne ouverte de l'ancienne roadmap dans le tableau du rangement
- **THEN** il trouve le fichier où elle est allée, ou la preuve qu'elle est déjà faite

### Requirement: Un ancien plan n'est ni retenu ni prouvé

Une Solution reprise d'un ancien plan MUST rester `open`, sans release. Un Problème écrit pour l'accueillir MUST dire
qu'aucun Retour ne le prouve encore.

#### Scenario: lire une Solution reprise

- **WHEN** quelqu'un ouvre une Solution venue de l'ancienne roadmap
- **THEN** il lit `status: open`, aucune release, et la ligne d'où elle vient

#### Scenario: lire un Problème repris

- **WHEN** quelqu'un ouvre un Problème écrit pendant le rangement
- **THEN** il lit que c'est une hypothèse, sans Retour

### Requirement: Une seule liste de plans vivante

L'ancienne roadmap et l'ancienne liste de dettes MUST être dans `docs/archive/`. Un document vivant MUST NOT y
renvoyer comme à l'état du projet.

#### Scenario: chercher les plans depuis le README

- **WHEN** quelqu'un suit le lien des plans depuis `README.md`, `AGENTS.md` ou `docs/README.md`
- **THEN** il arrive dans les dossiers de Viby, pas dans l'ancienne roadmap
