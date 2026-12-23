---
problem: viby-prerequisites
status: chosen
auditTopic: code
---

# Le repo a ses tests, son lint, ses types, sa CI, son README et ses secrets à part

Pour la personne qui code dans le repo, et pour l'agent qui l'aide. Le repo se lance, se teste et se contrôle d'une
commande, sur chaque PR, de la même façon dans tous les repos de Viby. Une seule spec type, la même partout : on ne
prend que les points qui manquent au repo, et on les adapte à ses outils (langage, gestionnaire de paquets, CI).

## Tests

Sur 2 repos qui manquent du même point (par exemple le lint), la carte « 📝 SPEC » écrit les mêmes exigences ; seuls
les outils et les commandes du repo diffèrent. Après le DEV, la liste du bon repo coche le point dans les deux repos.

## Ce qui manque à ce repo

- Un lint, ou un formateur. Cherché à la racine : `eslint.config.*`, `.eslintrc*`, `biome.json`, `ruff.toml`.
- Un contrôle des types quand le langage en a. Cherché à la racine : `tsconfig.json`, `mypy.ini`.
- Les secrets hors du code. Cherché à la racine : `.env.example`, `.env.sample`, `.env.template`.

Retenue par défaut le 2026-12-23 (carte AUDIT) : choix du coordinateur du projet, pas encore confirmé par Florian
