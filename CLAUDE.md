# Beer Pong League

> Projet `beerpong-elo` — fiche Hub : `hub/projects/beerpong-elo.md` (dépôt privé de Florian).
> État réel = la fiche (section « Situation ») + `PROJECTS.md` ; ne pas l'inventer.
> Les tâches du projet vivent dans `hub/tasks/` (`projects: ["[[beerpong-elo]]"]`), pas ici.

@AGENTS.md

## Skills du projet

Ils portent la connaissance de ce code. La méthode de travail vient de Viby et d'OpenSpec.

- **`ui-component`** — composant UI conforme au design system Everything ELO.
- **`elo-logic`** — calculs ELO, confirmation de match, anti-triche.
- **`supabase-migrations`** — migrations SQL (RLS, types générés).
- **`postgres-rpc`** — fonctions Postgres `SECURITY DEFINER`, et le bug du SQL Editor.
- **`edge-function`** — edge functions Supabase (JWT, validation, CORS).
- **`stripe-premium`** — checkout et droits premium.

`openspec-*` et `/opsx:*` sont générés par `openspec update` : ne pas les éditer à la main.
