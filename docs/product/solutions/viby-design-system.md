---
problem: viby-prerequisites
status: chosen
auditTopic: design-system
---

# Les écrans du repo partent d'un design system : jetons, composants partagés, Storybook et sa doc

Pour la personne qui fait les écrans, et pour l'agent qui en écrit. Chaque écran prend ses couleurs, ses espaces et
ses polices au même endroit, et réutilise les mêmes composants, montrés dans un Storybook et décrits dans une doc. La
mise en place est la même dans tous les repos de Viby : on ne prend que les points qui manquent au repo, et on les
adapte à son framework.

## Tests

Sur 2 repos qui manquent du même point (par exemple le Storybook), la carte « 📝 SPEC » écrit les mêmes exigences ;
seuls le framework et les dossiers du repo diffèrent. Après le DEV, la liste du bon repo coche le point dans les deux
repos.

## Ce qui manque à ce repo

- Une page ou un outil qui montre les composants. Cherché : `.storybook/main.*`, `**/*.stories.*`.
- Des composants partagés dans un dossier, sans doublon du même bouton. Regardé : `apps/web/src/components/`. Le dossier
  `design-system/` existe, mais `ponglo/` porte un deuxième bouton (`PButton`), utilisé presque partout.

Retenue par défaut le 2026-12-23 (carte AUDIT) : choix du coordinateur du projet, pas encore confirmé par Florian
