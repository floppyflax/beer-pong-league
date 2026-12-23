## 1. Les fiches de jeu

- [ ] 1.1 Écrire les tests de `game-catalog` dans `apps/web/tests/unit/games/sheets.test.ts` et vérifier qu'ils échouent
- [ ] 1.2 Écrire `packages/shared/src/games/sheets.ts` : les trois fiches prêtes et `createSheet` ; ajouter `./games/*` aux `exports` de `packages/shared/package.json` ; fini quand les tests 1.1 passent

## 2. De la saisie au résultat

- [ ] 2.1 Écrire les tests de `game-results` dans `apps/web/tests/unit/games/result.test.ts`, un par scénario, et vérifier qu'ils échouent
- [ ] 2.2 Écrire `packages/shared/src/games/result.ts` : les cinq façons de saisir et la liste des raisons de refus ; fini quand les tests 2.1 passent

## 3. Le classement

- [ ] 3.1 Écrire les tests de `group-rankings` dans `apps/web/tests/unit/games/ranking.test.ts`, un par scénario, et vérifier qu'ils échouent
- [ ] 3.2 Écrire `packages/shared/src/games/ranking.ts` : `rankGames`, avec le filtre par titre ; fini quand les tests 3.1 passent
- [ ] 3.3 Ajouter le test de non-régression : une suite de 2 000 matchs à deux équipes, tirée avec une graine fixe, rejouée avec `calculateEloChange` et avec `rankGames`, en ligue et en événement ; fini quand il n'y a aucun écart, match après match
- [ ] 3.4 Ajouter le test « jeu inventé » : un jeu créé avec `createSheet` est saisi puis classé de bout en bout ; fini quand il passe

## 4. La doc

- [ ] 4.1 Décrire le modèle commun dans `docs/architecture.md`, à côté du « Modèle ELO » actuel, en disant lequel sert au site et lequel sert à l'app ; fini quand les deux sections se renvoient l'une à l'autre

## 5. L'agent vérifie

- [ ] 5.1 Lancer `npm run lint`, `npm run test -- --run` et `npm run build` ; fini quand les trois passent
- [ ] 5.2 Lancer `npm run lint --workspace @elofight/shared` ; fini quand aucune erreur ne vient de `src/games/`
- [ ] 5.3 Vérifier que `src/games/` n'importe ni React, ni Supabase, ni un module du reste du paquet ; fini quand la recherche des `import` ne montre que des fichiers de `games/`
- [ ] 5.4 Mesurer le recalcul de 5 000 parties à quatre joueurs et noter le temps dans la PR ; fini quand il est sous 200 ms
- [ ] 5.5 Vérifier que `git diff` ne touche ni `apps/web/src`, ni `supabase/`, ni `packages/shared/src/utils/elo.ts`

## 6. Un humain vérifie

- [ ] 6.1 Lire dans la PR le tableau d'une soirée inventée (cinq parties de beer pong, trois de Catan, deux d'un jeu inventé) et dire si les points gagnés et perdus paraissent justes
