## Context

Voir `proposal.md` pour le pourquoi. Quatre contraintes guident l'approche :

- Le serveur sera un Worker Cloudflare avec une base D1 (du SQLite). Il doit tourner et se tester en entier sur un ordinateur, sans compte.
- Le calcul existe déjà dans `packages/shared/src/games/`. Le serveur l'appelle, il ne le recopie pas.
- D1 n'a pas de règles d'accès par ligne, comme la RLS de Supabase (invariant 6 de `AGENTS.md`). Le contrôle se fait donc dans le code du serveur.
- Le site et sa base ne doivent pas bouger.

Un essai jetable, hors du dépôt, a vérifié trois points sur une base D1 locale : l'identité sans compte fonctionne, elle se prolonge à l'usage, et le serveur peut importer le calcul partagé.

## Goals / Non-Goals

**Goals:**

- Un seul endroit décide qui peut lire ou écrire dans un groupe.
- Une partie envoyée deux fois, en retard ou dans le désordre donne le même classement.
- Ajouter un compte plus tard ne réécrit aucune partie.

**Non-Goals:**

- Garder un classement en cache.
- Prévoir les tables des saisons ou des soirées. Elles se calculeront à partir des mêmes parties.
- Remplacer Supabase pour le site actuel.

## Decisions

### 1. Un dossier `server/`, en dehors des paquets du monorepo

`server/` a son `package.json` et son `package-lock.json`. Il importe le calcul par un alias de `tsconfig.json` : `@elofight/shared/games/*` vers `../packages/shared/src/games/*`.

- Autre option : `apps/api`, dans les paquets du monorepo. Essayé sur une copie : 141 paquets de plus à installer à chaque mise en ligne du site, et trois versions du site changées (`zod`, `ws`, `semver`).
- Les outils de Cloudflare demandent Node 22. La CI actuelle utilise Node 20 : le serveur a donc sa propre tâche.

### 2. Hono, Better Auth, zod, et du SQL écrit à la main

Hono reçoit les demandes, zod vérifie leur forme, Better Auth gère l'identité. Les requêtes SQL sont préparées et leurs valeurs toujours passées à part.

- Autre option : un ORM comme Drizzle. Pour quatre tables et une quinzaine de requêtes, il ajoute une couche à apprendre sans rien simplifier.
- Autre option : écrire l'identité à la main. L'email, Apple et Google arrivent ensuite, et Better Auth les fournit.

### 3. Quatre tables, plus celles de Better Auth

| Table | Contenu | Règle portée par la base |
| --- | --- | --- |
| `groups` | nom, code du lien, date | code du lien unique |
| `players` | groupe, nom, clé du nom, `user_id` ou rien, admin ou membre | une clé de nom par groupe ; un `user_id` par groupe |
| `sheets` | groupe, clé du nom, fiche en JSON | une clé de nom par groupe |
| `games` | groupe, identifiant, jeu, titre, date jouée, statut, camps et détail en JSON, auteur, date de retrait | identifiant unique dans le groupe |

- Un joueur sans l'app est un joueur sans `user_id`. Les parties citent les joueurs, jamais les comptes. Prendre une place, la libérer ou ajouter un compte ne touche donc qu'une ligne.
- Les règles d'unicité sont dans la base, pas seulement dans le code : deux demandes au même instant ne peuvent pas passer toutes les deux.
- Les camps restent en JSON, car on lit toujours une partie entière. Une table de plus n'aiderait que pour chercher les parties d'une personne, ce qu'aucun écran prévu ne demande.
- `status` vaut toujours `confirmed` dans ce change. La colonne existe car le calcul la lit déjà.

### 4. L'identité : une session longue, sans compte

Better Auth, avec ses modules `anonymous` et `bearer`. Le téléphone garde un jeton et l'envoie à chaque demande. La session dure 365 jours et se prolonge à l'usage, au plus une fois par jour.

- L'enregistrement de l'adresse IP est coupé (`disableIpTracking`) : rien ne s'en sert.
- Seul le jeton compte, jamais un cookie. Un téléphone garde les cookies de lui-même, et Better Auth le traiterait alors comme un navigateur et refuserait certaines demandes.
- Relier un compte plus tard passera par `onLinkAccount`, qui changera le `user_id` des joueurs concernés.

### 5. Une seule porte d'entrée par groupe

Toutes les routes `/groups/:groupId/*` passent par une même vérification : trouver le joueur de cette identité dans ce groupe, sinon répondre `unknown-group`. Chaque requête SQL filtre aussi sur `group_id`.

Un test parcourt la liste des routes déclarées et appelle chacune avec une personne extérieure. Une route ajoutée sans la vérification fait échouer ce test.

### 6. Prendre une place en une seule écriture

`UPDATE players SET user_id = ? WHERE id = ? AND group_id = ? AND user_id IS NULL`. Si aucune ligne ne change, la place est déjà prise. Rien n'est lu avant : deux personnes ne peuvent donc pas gagner la même place.

Le code du lien est un nombre aléatoire de 128 bits. Il n'y a pas de code court à taper : il se devinerait, et un lien s'envoie dans n'importe quelle messagerie.

### 7. Saisir et corriger sont deux gestes différents

Le téléphone choisit l'identifiant de la partie, puis l'envoie par `PUT`. Si l'identifiant existe déjà dans le groupe, le serveur renvoie la partie telle qu'elle est, sans la modifier. Corriger passe par `PATCH`, retirer par `DELETE`, rétablir par `POST …/restore`.

- Autre option : un seul `PUT` pour créer et corriger. Un envoi répété en retard effacerait alors une correction.
- Retirer écrit une date, sans effacer la ligne.

### 8. Le classement se calcule à chaque lecture

Le serveur lit les parties du jeu dans ce groupe et appelle `rankGames`. Rien n'est enregistré, donc une correction n'a rien à réparer.

Mesuré avec Node sur la machine de développement, lecture du JSON comprise :

| Parties du jeu | Temps de calcul |
| --- | --- |
| 100 | 1,3 ms |
| 500 | 4,5 ms |
| 1 000 | 5,7 ms |
| 3 000 | 17,8 ms |

Une bande qui joue six sets par semaine en compte environ 300 par an. L'offre gratuite de Cloudflare coupe à 10 ms par demande, l'offre payante non. Le temps réel se mesurera à la mise en ligne.

### 9. Un refus est une raison, pas un message

Une réponse refusée contient `{ "reason": "name-taken" }`, prise dans une liste fermée, avec le code HTTP qui convient. L'app traduit la raison (invariant 10). Une panne répond `server-error`, sans détail.

### 10. Les tests passent par de vraies demandes

Les tests envoient des demandes HTTP au serveur, avec une vraie base D1 locale créée par les migrations du dépôt (`@cloudflare/vitest-plugin`). La base est neuve pour chaque fichier de test, pas pour chaque test : chaque test crée donc son propre groupe.

Un test compare les tables attendues par Better Auth à celles des migrations. Une mise à jour de la bibliothèque qui changerait ses tables se verra ainsi avant la mise en ligne.

## Risks / Trade-offs

- [Sans RLS, une requête mal écrite montre un autre groupe] → une seule porte d'entrée, le filtre `group_id` dans chaque requête, et le test qui parcourt toutes les routes.
- [L'ancien téléphone d'une place libérée connaît encore le lien] → l'écran proposera de remplacer le lien en même temps. Le serveur garde les deux gestes séparés.
- [Quelqu'un prend la place d'un autre] → l'admin libère la place, et aucune partie n'est perdue.
- [Better Auth ouvre des routes dont l'app ne se sert pas] → la mise en ligne n'aura lieu qu'avec une limite de requêtes. Email et mot de passe restent éteints.
- [Le serveur et le calcul partagé évoluent séparément] → la tâche de CI du serveur se lance aussi quand `packages/shared/` change.
- [Un secret local finit dans le dépôt, qui est public] → `.dev.vars` est ignoré par Git. Les tests utilisent une valeur factice, écrite comme telle.

## Migration Plan

Ce change ne met rien en ligne. Le revenir en arrière consiste à supprimer `server/` et sa tâche de CI.

La mise en ligne aura son propre change et demandera l'accord de Florian sur : le compte Cloudflare, une base créée dans l'Union européenne, le secret de session, la limite de requêtes et l'offre à 5 $ par mois.
