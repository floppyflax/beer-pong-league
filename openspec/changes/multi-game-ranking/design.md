## Context

Voir `proposal.md` pour le pourquoi. Trois contraintes guident l'approche :

- Le code doit tourner à deux endroits : sur le serveur, qui fait foi (invariant 7 de `AGENTS.md`), et dans l'app, pour montrer les points avant la réponse du serveur.
- Le serveur sera un Worker Cloudflare. Le code ne peut donc dépendre ni de React, ni de Supabase, ni d'un stockage.
- Le site actuel doit garder ses points à l'identique.

## Goals / Non-Goals

**Goals:**

- Des fonctions pures : mêmes entrées, même résultat, sans horloge ni réseau.
- Un seul endroit qui connaît la formule pour la nouvelle app.
- Un nouveau jeu s'ajoute avec une seule fiche, qu'elle vienne du code ou d'un groupe.

**Non-Goals:**

- Remplacer `calculateEloChange` ou les fonctions SQL du site actuel.
- Choisir la forme des tables. Les types décrivent une partie en mémoire, pas une ligne de base.
- Garder un classement en cache. À mesurer quand une vraie base existera.

## Decisions

### 1. Le code va dans `packages/shared/src/games/`

Trois fichiers : `sheets.ts` (les fiches prêtes et la création d'une fiche), `result.ts` (saisie vers résultat), `ranking.ts` (parties vers classement). On les importe par `@elofight/shared/games/*`, pas par l'entrée générale du paquet, qui charge Supabase et React.

- Autre option : un paquet `packages/core`. Plus net, mais il demande sa propre configuration de types et de tests, pour trois fichiers.
- Les tests vont dans `apps/web/tests/unit/games/`, où la CI les lance déjà.

### 2. Le classement ne lit que les camps et les places

```ts
type Side = { playerIds: string[]; place: number };
type PlayedGame = {
  id: string;
  sheetId: string;          // 'beer-pong', 'padel', 'board-games', ou un jeu du groupe
  title?: string;           // « Catan », pour les jeux de société
  playedAt: string;         // date ISO, en UTC
  status: 'pending' | 'confirmed' | 'rejected';
  sides: Side[];
  detail?: GameDetail;      // gobelets, sets ou scores, pour l'affichage seulement
};
```

Le détail du score reste à part. Ainsi, aucune règle propre à un jeu ne peut entrer dans le calcul.

### 3. La formule : chaque camp contre chaque autre, puis la moyenne

Pour un camp `i` parmi `n` :

```
attendu(i, j) = 1 / (1 + 10^((force(j) - force(i)) / 400))
obtenu(i, j)  = 1 si i finit devant j, 0,5 à égalité, 0 sinon
points(joueur) = arrondi( K du joueur × somme sur j de (obtenu - attendu) / (n - 1) )
```

À deux camps, la somme n'a qu'un terme et `n - 1` vaut 1 : c'est la formule actuelle.

- Diviser par `n - 1` garde la même mise pour tous les jeux. Sans cela, une partie à huit pourrait faire bouger les points sept fois plus qu'un beer pong.
- Autre option : une formule faite pour les parties à plusieurs, comme TrueSkill. Elle est plus précise avec beaucoup de parties, mais plus dure à expliquer, et elle changerait les points du beer pong.

### 4. Le classement se recalcule depuis le début, à chaque fois

`rankGames(parties, { sheetId, title?, pace: 'group' | 'evening' })` garde les parties confirmées de ce jeu, les trie par date puis par identifiant, et rejoue tout. L'appelant choisit les parties à fournir : tout le groupe, une soirée, ou une saison plus tard. Le jeu est obligatoire, pour que deux jeux ne puissent pas se mélanger par oubli.

Le calcul d'une seule partie est à part, dans `pointChanges(camps, niveaux, pace)`, pour se tester avec des niveaux choisis.

- Corriger une partie revient à corriger une donnée, sans réparation à la main. Le site actuel a besoin de deux fonctions SQL de recalcul pour cela.
- Rien n'est enregistré : le même appel avec une partie imaginée donne ses points à l'avance. Un écran pourra donc montrer ce qu'on gagne ou perd avant de jouer.
- Les mises (64, 32 puis 16) tiennent dans une seule constante. Les changer plus tard ne touche pas au reste du calcul.
- Le coût mesuré sur un prototype est de 28 ms pour 5 000 parties à quatre joueurs.

### 5. Une fiche est une donnée, pas du code

Une fiche ne contient que du texte, des nombres et des listes, jamais de fonction. Celles des jeux prêts sont écrites dans `sheets.ts`. Celles d'un groupe seront enregistrées en base par le change suivant, au même format.

`createSheet(saisie, fichesDuGroupe)` complète les valeurs par défaut et refuse un nom déjà pris. Les noms sont comparés sans majuscules, accents, espaces ni tirets. L'appelant fournit l'identifiant : s'il venait du nom, renommer un jeu puis en créer un autre sous l'ancien nom mélangerait les deux classements.

- Autre option : une fiche unique « autre jeu » et un nom tapé à chaque partie. Plus rapide à écrire, mais une faute de frappe crée un second classement, et le jeu du groupe reste un cas à part.

Un classement correspond toujours à une fiche. Pour les jeux de société, `rankGames` accepte aussi un titre, comparé de la même façon.

- Autre option : un classement par titre de jeu de société. Un groupe rejoue rarement vingt fois au même titre, donc chaque classement resterait presque vide.

### 6. Une saisie refusée renvoie une raison, pas une exception

`toResult(fiche, saisie)` renvoie `{ ok: true, result }` ou `{ ok: false, reason }`, avec une liste fermée de raisons. L'écran traduit la raison en message (invariant 10).

## Risks / Trade-offs

- [Un gros groupe rejoue des milliers de parties à chaque affichage] → le coût mesuré est faible. Un cache s'ajoute derrière `rankGames` sans changer les règles.
- [Un groupe change la règle d'un jeu, du plus haut au plus bas score] → les places déjà enregistrées ne bougent pas, seules les parties suivantes suivent la nouvelle règle.
- [Des noms de jeux choquants, car le texte est libre] → ils restent visibles du seul groupe. Le signalement demandé par les stores se traite avec les écrans.
- [Une fiche modifiée rend d'anciennes parties impossibles] → la fiche est vérifiée à la saisie seulement. Le classement ne relit jamais les limites.
- [Le compilateur ne passe pas sur tout `packages/shared` aujourd'hui, 2 erreurs dans `dateUtils.ts`] → ce change ne les corrige pas, mais n'en ajoute aucune.
