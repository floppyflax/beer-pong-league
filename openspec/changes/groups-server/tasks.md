## 1. Le socle

- [ ] 1.1 Créer `server/` : `package.json`, `package-lock.json`, `tsconfig.json`, `wrangler.jsonc`, `vitest.config.ts`, et une route `/health` ; fini quand son test passe et que `git diff` ne montre aucun changement dans le `package-lock.json` de la racine
- [ ] 1.2 Ajouter `.wrangler/` et `.dev.vars` au `.gitignore` ; fini quand `git status` ne les montre plus après un lancement local
- [ ] 1.3 Ajouter la tâche « Server » à la CI, sous Node 22 : types puis tests ; fini quand elle est verte sur la PR
- [ ] 1.4 Écrire les migrations `server/migrations/` : les tables de Better Auth, puis `groups`, `players`, `sheets` et `games` ; fini quand elles s'appliquent sur une base vide et que le test de comparaison avec Better Auth passe

## 2. L'identité

- [ ] 2.1 Écrire les tests de `device-session`, un par scénario, et vérifier qu'ils échouent
- [ ] 2.2 Brancher Better Auth : identité sans compte, jeton, session de 365 jours prolongée à l'usage, adresse IP non gardée ; fini quand les tests 2.1 passent

## 3. Les groupes

- [ ] 3.1 Écrire les tests de `groups`, un par scénario, et vérifier qu'ils échouent
- [ ] 3.2 Écrire la porte d'entrée d'un groupe et le test qui appelle chaque route avec une personne extérieure ; fini quand retirer la vérification d'une route fait échouer ce test
- [ ] 3.3 Créer un groupe, lister ses groupes, ajouter et renommer un joueur ; fini quand leurs tests passent
- [ ] 3.4 Ouvrir le lien, prendre une place, entrer sous un nouveau nom ; fini quand leurs tests passent, dont celui des deux personnes au même instant
- [ ] 3.5 Remplacer le lien et libérer une place ; fini quand leurs tests passent
- [ ] 3.6 Créer un jeu avec `createSheet` ; fini quand ses tests passent, dont celui du même nom au même instant

## 4. Les parties et le classement

- [ ] 4.1 Écrire les tests de `game-recording`, un par scénario, et vérifier qu'ils échouent
- [ ] 4.2 Saisir une partie avec `toResult` ; fini quand ses tests passent, dont l'envoi répété et l'envoi en retard
- [ ] 4.3 Corriger, retirer et rétablir une partie ; fini quand leurs tests passent
- [ ] 4.4 Donner l'historique par pages de 50 et le classement avec `rankGames` ; fini quand leurs tests passent

## 5. La doc

- [ ] 5.1 Écrire `server/README.md` : lancer le serveur, lancer les tests, ajouter une migration ; fini quand suivre ses commandes sur une copie neuve suffit à tout faire tourner
- [ ] 5.2 Décrire le serveur et ses tables dans `docs/architecture.md`, en disant ce qui sert au site et ce qui sert à l'app ; fini quand les deux parties se renvoient l'une à l'autre, et que la ligne `server/` à ajouter dans `AGENTS.md` est montrée dans la PR

## 6. L'agent vérifie

- [ ] 6.1 Lancer les types et les tests de `server/`, puis `npm run lint`, `npm run test -- --run` et `npm run build` à la racine ; fini quand tout passe
- [ ] 6.2 Rejouer une saison de padel de bout en bout par de vraies demandes : quatre joueurs, un seul téléphone, 30 sets, une correction, un retrait ; fini quand le classement est identique à `rankGames` appelé directement
- [ ] 6.3 Casser volontairement six règles (accès, admin, auteur, nom unique, place prise, envoi répété) ; fini quand un test échoue à chaque fois
- [ ] 6.4 Vérifier que `git diff` ne touche ni `apps/`, ni `supabase/`, ni le calcul partagé, et ne contient aucun secret

## 7. Un humain vérifie

- [ ] 7.1 Lire dans la PR le récit d'une séance de padel (créer le groupe, ajouter trois amis, saisir six sets, corriger un score, un ami installe l'app) et dire si l'enchaînement correspond à une vraie séance
