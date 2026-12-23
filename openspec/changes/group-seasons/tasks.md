## 1. Le calendrier

- [ ] 1.1 Écrire les tests du requirement « Un calendrier par groupe », un par scénario, dans `apps/web/tests/unit/games/`, et vérifier qu'ils échouent
- [ ] 1.2 Écrire le numéro de saison d'une date et les dates d'une saison dans `packages/shared/src/games/seasons.ts` ; fini quand les tests 1.1 passent, ainsi qu'un test qui vérifie sur 1 000 dates tirées au hasard que chacune tombe entre le début et la fin de sa saison

## 2. Les points et le champion

- [ ] 2.1 Écrire les tests des points, du champion, du nouveau venu et des corrections, un par scénario, et vérifier qu'ils échouent ; fini quand l'exemple d'Ana, Bob, Chloé et Dan y est, au point près
- [ ] 2.2 Écrire le classement de chaque saison à partir du résultat de `rankGames` ; fini quand les tests 2.1 passent, sans changement dans `ranking.ts`
- [ ] 2.3 Vérifier sur une longue suite de parties tirées au hasard que, pour chaque joueur, 1000 plus la somme de ses points de saison donne son niveau ; fini quand ce test passe

## 3. Le serveur

- [ ] 3.1 Écrire les tests des deux lectures, un par scénario, avec un groupe créé dans le passé, et vérifier qu'ils échouent
- [ ] 3.2 Ajouter `season` au classement d'un jeu ; fini quand ses tests passent et que ceux du classement passent toujours
- [ ] 3.3 Ajouter la lecture des saisons finies, derrière la porte d'entrée du groupe ; fini quand ses tests passent et que `test/access.test.ts` couvre la nouvelle adresse
- [ ] 3.4 Décrire les saisons dans `server/README.md` et `docs/architecture.md`, avec la différence avec le site et la mise en garde sur un changement de la règle des points ; fini quand les deux documents se renvoient l'un à l'autre

## 4. L'agent vérifie

- [ ] 4.1 Lancer les types et les tests de `server/`, puis `npm run lint`, `npm run test -- --run` et `npm run build` à la racine ; fini quand tout passe
- [ ] 4.2 Mesurer le classement et les saisons d'un groupe de 1 000 parties, avant et après ; fini quand les deux temps sont notés dans la PR
- [ ] 4.3 Casser volontairement cinq règles (date de coupure, retour à zéro, nouveau venu, exception du premier jeu, égalité en tête) ; fini quand un test échoue à chaque fois
- [ ] 4.4 Jouer deux saisons de padel de bout en bout sur le vrai serveur local ; fini quand la réponse est recopiée dans la PR
- [ ] 4.5 Vérifier que `git diff` ne touche ni les écrans, ni `supabase/`, ni les migrations du serveur, et ne contient aucun secret

## 5. Un humain vérifie

- [ ] 5.1 Lire dans la PR les deux saisons de padel jouées en 4.4 et dire si le champion annoncé paraît juste
