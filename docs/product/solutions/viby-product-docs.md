---
problem: viby-prerequisites
status: chosen
auditTopic: product-docs
changes:
  - viby-product-docs
---

# Le repo garde son produit dans Viby : Résultats, Problèmes, Solutions, Retours, specs et changes

Pour la personne qui pilote le produit, et pour les cartes de Viby. Les Résultats, les Problèmes, les Solutions et
les Retours vivent dans leurs dossiers, et les specs et les changes OpenSpec dans les leurs. L'Artefact du Produit
les lit tous de la même façon, dans tous les repos de Viby : on ne prend que les dossiers qui manquent au repo.

## Tests

Sur 2 repos qui manquent du même point (par exemple le dossier des Retours), la carte « 📝 SPEC » écrit les mêmes
exigences. Après le DEV, la liste du bon repo coche le point dans les deux repos, et l'Artefact les montre.

## Ce qui manque à ce repo

- Le dossier des Résultats. Cherché : un fichier sous `docs/product/outcomes/`.
- Le dossier des Problèmes. Cherché : un fichier sous `docs/product/problems/`.
- Le dossier des Solutions. Cherché : un fichier sous `docs/product/solutions/`.
- Le dossier des Retours. Cherché : un fichier sous `docs/feedbacks/`.
- Les specs OpenSpec du repo. Cherché : un fichier sous `openspec/specs/`.
- Un dossier de changes à jour. Cherché : un fichier sous `openspec/changes/`.

Retenue par défaut le 2026-12-23 (carte AUDIT) : choix du coordinateur du projet, pas encore confirmé par Florian
