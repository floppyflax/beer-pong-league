---
problem: viby-prerequisites
status: chosen
auditTopic: agent-tools
---

# L'agent a ses règles, les skills OpenSpec, un garde-fou git, ses droits écrits et les réglages de Viby

Pour la personne qui confie le repo à un agent, et pour l'agent lui-même. L'agent lit les mêmes règles à chaque
session, suit le flux OpenSpec, ne peut pas casser l'historique git, et sait ce qu'il a le droit de faire. La mise
en place est la même dans tous les repos de Viby : on ne prend que les points qui manquent au repo, et on les adapte
à ses commandes.

## Tests

Sur 2 repos qui manquent du même point (par exemple le garde-fou git), la carte « 📝 SPEC » écrit les mêmes
exigences ; seules les commandes du repo diffèrent. Après le DEV, la liste du bon repo coche le point dans les deux
repos.

## Ce qui manque à ce repo

- Un garde-fou git pour l'agent. Cherché : `"hooks"` dans `.claude/settings.json`.
- Les droits de l'agent écrits. Cherché : `"permissions"` dans `.claude/settings.json`.

Retenue par défaut le 2026-12-23 (carte AUDIT) : choix du coordinateur du projet, pas encore confirmé par Florian
