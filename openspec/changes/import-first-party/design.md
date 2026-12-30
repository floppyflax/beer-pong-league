## Context

Voir `proposal.md` pour le pourquoi. La copie est un fichier CSV à trois colonnes : le nom d'une table, son nombre de lignes et ses lignes en JSON. Le serveur de la nouvelle app garde des groupes, des joueurs et des parties dans une base D1 (`server/migrations/0002_groups.sql`).

## Goals / Non-Goals

**Goals:**

- Lancer la reprise deux fois ne crée rien en double.
- Le résultat se lit et se vérifie avant d'être envoyé.

**Non-Goals:**

- Un outil général de reprise. Il sert une fois, puis s'efface.

## Decisions

### 1. Un script qui écrit du SQL, sans rien envoyer

Le script lit la copie et l'identifiant d'un événement ou d'une ligue, puis écrit un fichier SQL et un résumé : joueurs, matchs, matchs écartés et leur raison. Florian lit le résumé avant l'envoi vers D1.

- Autre option : appeler les adresses du serveur. Il faudrait se faire passer pour chaque auteur, et le beer pong y exige un nombre de gobelets que l'ancienne base n'a pas.

### 2. Ce qui devient quoi

| Ancienne base | Nouvelle app |
| --- | --- |
| Événement, ou ligue | Groupe, créé à la date de sa première partie, avec un nouveau lien privé |
| Joueur inscrit | Joueur sans l'app, sous le nom porté dans cet événement ou cette ligue (`pseudo_override`, sinon `pseudo`) |
| Joueur cité par un match sans être inscrit | Joueur ajouté au groupe, signalé dans le résumé |
| Créateur de l'événement ou de la ligue | Admin du groupe, dont la place reste à prendre par le lien |
| Match confirmé | Partie de beer pong : le score le plus haut donne la place 1 |
| Match refusé, en attente ou à égalité | Écarté, et compté dans le résumé |
| Auteur du match | Joueur qui l'a saisi, sinon l'admin |

Le score n'est pas repris : aucun match n'a de gobelets restants, et la fiche du beer pong n'affiche que cela. Le classement ne lit que la place.

Les dates s'écrivent comme celles du serveur (`2026-05-23T20:15:00.000Z`) : l'historique les compare comme du texte, et le format de Postgres casserait son ordre.

Le fichier SQL n'est pas contrôlé par le serveur. Le script vérifie donc lui-même qu'un match a deux camps, d'un à trois joueurs chacun, et aucun joueur en double.

### 3. Deux joueurs du même nom

Un groupe refuse deux noms semblables. Le script compare avec `nameKey`, comme le serveur, et ajoute un numéro au second (« Alex 2 ») et le signale dans le résumé. L'admin peut ensuite le renommer. Un nom de plus de 40 caractères est coupé, et signalé aussi.

### 4. Des identifiants repris de l'ancienne base

Le groupe et les parties gardent leur identifiant. Un joueur prend celui de son inscription, et non le sien : la même personne peut être dans les deux groupes, et la nouvelle app veut un joueur distinct dans chacun. Relancer le script produit les mêmes lignes, et l'envoi ignore celles qui existent déjà.

## Risks / Trade-offs

- [Prendre la place de quelqu'un d'autre] → c'est déjà la règle des groupes : l'admin peut libérer une place.
- [Quelqu'un prend la place de l'admin] → l'app ne permet pas de la récupérer, car seul l'admin libère une place. Florian prend donc la sienne **avant** de partager le lien.
- [Corriger une partie reprise] → l'app demandera les gobelets restants, que l'ancienne base n'a pas.

## Migration Plan

1. Le serveur est en ligne, avec une base D1 dans l'Union européenne.
2. Florian lance le script sur son ordinateur et lit le résumé.
3. Avec son accord, le fichier part vers D1, et on compare le nombre de joueurs et de parties.
4. Florian prend la place de l'admin de chaque groupe, puis partage les liens.

**Retour en arrière** : tant que personne n'a rejoint le groupe, effacer ses lignes, avec l'accord de Florian.
