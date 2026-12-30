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

Le script lit la copie et l'identifiant d'un événement, puis écrit un fichier SQL et un résumé : joueurs, matchs, matchs écartés et leur raison. Florian lit le résumé avant l'envoi vers D1.

- Autre option : appeler les adresses du serveur. Il faudrait se faire passer pour chaque auteur, et le beer pong y exige un nombre de gobelets que l'ancienne base n'a pas.

### 2. Ce qui devient quoi

| Ancienne base | Nouvelle app |
| --- | --- |
| Événement | Groupe, créé à la date de sa première partie, avec un nouveau lien privé |
| Joueur inscrit à l'événement | Joueur sans l'app, sous le nom porté ce soir-là (`pseudo_override`, sinon `pseudo`) |
| Créateur de l'événement | Admin du groupe, dont la place reste à prendre par le lien |
| Match confirmé | Partie de beer pong : le score le plus haut donne la place 1 |
| Match refusé ou en attente | Écarté, et compté dans le résumé |
| Auteur du match | Joueur qui l'a saisi, sinon l'admin |

Le score n'est pas repris : aucun match n'a de gobelets restants, et la fiche du beer pong n'affiche que cela. Le classement ne lit que la place.

### 3. Deux joueurs du même nom

Un groupe refuse deux noms semblables. Le script ajoute un numéro au second (« Alex 2 ») et le signale dans le résumé. L'admin peut ensuite le renommer.

### 4. Les anciens identifiants sont gardés

Le groupe, les joueurs et les parties gardent leur identifiant. Relancer le script produit les mêmes lignes, et l'envoi ignore celles qui existent déjà.

## Risks / Trade-offs

- [Prendre la place de quelqu'un d'autre] → c'est déjà la règle des groupes : l'admin peut libérer une place.
- [L'admin n'a pas de place à la reprise] → Florian prend la sienne avant de partager le lien. Vérifier que prendre une place d'admin par le lien donne bien ses droits.

## Migration Plan

1. Le serveur est en ligne, avec une base D1 dans l'Union européenne.
2. Florian lance le script sur son ordinateur et lit le résumé.
3. Avec son accord, le fichier part vers D1, et on compare le nombre de joueurs et de parties.

**Retour en arrière** : tant que personne n'a rejoint le groupe, effacer ses lignes, avec l'accord de Florian.
