## 1. Les dossiers et leurs modes d'emploi

- [ ] 1.1 Écrire `README.md` dans `docs/product/outcomes/`, `docs/product/problems/`, `docs/product/solutions/` et `docs/feedbacks/` : ce que c'est, la forme de l'en-tête, un exemple ; fini quand les quatre fichiers existent et que celui des Retours dit la règle du repo public
- [ ] 1.2 Écrire `openspec/specs/README.md` : une spec naît quand un change touche sa capacité ; fini quand `openspec validate --all --strict` passe encore

## 2. Reprendre les anciens plans

- [ ] 2.1 Relire dans le code chaque preuve de la table « Déjà fait » de `design.md` ; fini quand chaque preuve est confirmée, ou sa ligne déplacée vers une autre table
- [ ] 2.2 Écrire les 6 Problèmes et les 17 Solutions de `design.md`, en `status: open` ; fini quand `grep -L "status: open"` sur ces 17 Solutions ne sort rien, et qu'aucune n'a de `release:`
- [ ] 2.3 Écrire les 8 dettes et les 3 tâches ; fini quand chaque fichier a `status: open`, une date, et dit où et pourquoi
- [ ] 2.4 Écrire les 5 Recherches, une question chacune ; fini quand `long-term-ideas` cite les 13 idées
- [ ] 2.5 Écrire `docs/product/README.md` avec le tableau du rangement ; fini quand chaque ligne ouverte des deux anciennes listes y figure

## 3. Fermer l'ancien système

- [ ] 3.1 Déplacer `docs/roadmap.md` et `docs/tech-debt.md` dans `docs/archive/` par `git mv`, avec une ligne en tête ; fini quand `git log --follow` montre leur histoire
- [ ] 3.2 Corriger les liens dans `README.md`, `AGENTS.md`, `docs/README.md`, `docs/context-facade.md`, `docs/brand-kit-everything-elo.md`, `docs/product-context.md`, `docs/design-system.md` et `openspec/config.yaml` ; fini quand `grep -rnE "(roadmap|tech-debt)\.md"` hors archive, audit et changes ne montre que des liens vers `docs/archive/`

## 4. L'agent vérifie

- [ ] 4.1 Lancer la liste du bon repo de Viby (`repo-checklist.mjs`) ; fini quand les points « Problèmes », « Solutions », « Retours » et « changes » sont lus, et que tout « manque » restant est expliqué dans la PR
- [ ] 4.2 Vérifier que chaque lien relatif des fichiers changés mène à un fichier ; fini quand aucun n'est cassé
- [ ] 4.3 Vérifier que `git diff --stat` ne touche ni `apps/`, ni `packages/`, ni `supabase/`
- [ ] 4.4 Chercher un prix ou le propos d'une personne dans les fichiers ajoutés ; fini quand il n'y en a pas
- [ ] 4.5 Juste avant l'archive, vérifier que l'Artefact montre au moins un Résultat ; fini quand il est visible

## 5. Un humain vérifie

- [ ] 5.1 Indispensable : seul Florian peut dire ce que le produit vise. Écrire le premier Résultat avec lui dans une carte « 🎯 STRAT », une fois la vision posée ; fini quand un Résultat est sur `main`
- [ ] 5.2 Doute métier : les 6 Problèmes repris décrivent-ils de vraies gênes ? J'ai pris : on les garde comme hypothèses, sans Retour ; fini quand Florian les a parcourus
