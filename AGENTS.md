# Beer Pong League — consignes communes aux agents

Application web + mobile de gestion de ligues et événements de beer-pong, avec classement ELO. Backend Supabase, paiement Stripe, hébergement Vercel. Monorepo **web (React + Vite) / mobile (React Native) / shared**.

> Lu par tous les agents (Claude, Codex…) à chaque session : il reste court et renvoie vers `docs/`. Vue d'ensemble : [`README.md`](README.md).

**Ce dépôt est public.** N'y écris ni nom, ni contact, ni propos d'une personne sans son accord, ni secret.

---

## Monorepo

```
apps/
  web/       # React 18 + Vite 5 + Tailwind (app principale)
  mobile/    # React Native / Expo (en partie branché, cf. docs/tech-debt.md §F)
packages/
  shared/    # Types, services, contextes et hooks partagés web/mobile
server/      # Serveur de la nouvelle app (Cloudflare), hors workspaces, pas en ligne — cf. server/README.md
supabase/
  functions/ # Edge functions (create-checkout-session, verify-payment-session)
  migrations/ # Migrations SQL numérotées
openspec/    # Specs et changes en cours
docs/        # Documentation vivante
.claude/     # Skills propres au projet
```

## Commandes

Depuis la racine (les scripts délèguent à `apps/web` via `--prefix`) :

| Commande | Usage |
|---|---|
| `npm run dev` | Dev server Vite web (port 5173) |
| `npm run build` | `tsc && vite build` |
| `npm run test -- --run` | Suite Vitest unit + integration |
| `npm run test:e2e` | Playwright (lent, autostart dev server) |
| `npm run lint` | ESLint strict (`--max-warnings 0`) |
| `supabase functions deploy <name>` | Déployer une edge function |

---

## Invariants critiques

**Règles non négociables.** Un agent qui les viole casse la prod ou la sécurité.

1. **Toujours vérifier `isSupabaseAvailable()`** avant toute opération DB. Fallback `localStorage` sinon.
2. **Data transformation snake_case ↔ camelCase** systématique entre DB et app. Helpers dans `DataTransformer`.
3. **State updates immutables uniquement** : `setLeagues(prev => [...prev, x])`, jamais `leagues.push(x)`.
4. **Tokens Everything ELO obligatoires** — aucune couleur hardcodée. Palette dans `apps/web/tailwind.config.js` (`navy`, `electric-blue`, `ping-yellow`, `signal-red`, `lime`, `cool-gray`, `bronze`). Utilitaires : `rounded-card`, `shadow-modal`, `border-card`.
5. **Secrets serveur uniquement** — `STRIPE_SECRET_KEY`, `service_role` key restent en edge function. Aucune exception.
6. **RLS sur chaque table Supabase** — pas de table sans policies. Voir [`supabase-migrations`](.claude/skills/supabase-migrations/SKILL.md).
7. **ELO calculé côté serveur** pour les matchs ranked confirmés (anti-cheat). Voir [`elo-logic`](.claude/skills/elo-logic/SKILL.md).
8. **ELO toujours local au contexte** — par event ou par league, jamais d'agrégat global. Stats lifetime app-wide = matchs joués / win rate / streak. Voir `docs/architecture.md` §Modèle ELO.
9. **Jamais de `any`** — `unknown` si le type est réellement inconnu. Strict mode enforce.
10. **Jamais exposer une erreur technique à l'utilisateur** — `toast.error('message user-friendly')`, pas `console.error(err)` tout seul.

---

## Où vit la connaissance

| Sujet | Où |
|---|---|
| Patterns, anti-patterns, naming conventions | [`docs/product-context.md`](docs/product-context.md) |
| Architecture système, schéma DB, services | [`docs/architecture.md`](docs/architecture.md) |
| Design system : lexique composants + cartographie incohérences UI | [`docs/design-system.md`](docs/design-system.md) |
| Identité de marque : palette hex, typo, tokens | [`docs/brand-kit-everything-elo.md`](docs/brand-kit-everything-elo.md) |
| Roadmap + fonctionnalités livrées/backlog | [`docs/roadmap.md`](docs/roadmap.md) |
| Tech debt + chantiers en attente + tâches admin user | [`docs/tech-debt.md`](docs/tech-debt.md) |
| Auth flow anonyme → OTP → merge | [`docs/auth-identity.md`](docs/auth-identity.md) |
| Paiements Stripe + premium | [`docs/payments.md`](docs/payments.md) |
| Supabase config + edge functions | [`docs/supabase.md`](docs/supabase.md) |
| Testing strategy | [`docs/testing.md`](docs/testing.md) |
| Déploiement Vercel | [`docs/deployment.md`](docs/deployment.md) |
| Découper `LeagueContext` (chantier B) | [`docs/context-facade.md`](docs/context-facade.md) |
| Mémoire historique (BMAD 2026-01) | [`docs/archive/bmad-legacy/`](docs/archive/bmad-legacy/) |

---

## Méthode de travail

Le travail produit passe par **Viby**, qui s'appuie sur **OpenSpec**.

- **Petit défaut, wording, petit écran** : un fix direct, sur sa branche, avec ses tests, puis une PR.
- **Nouvelle fonction, ou changement du design system** : un change dans `openspec/changes/` d'abord (`proposal.md`, `specs/`, `tasks.md`). Pas de code sans son change fusionné. Une fois vérifié, le change est archivé.
- **Avant une PR** : `npm run lint`, `npm run test -- --run`, `npm run build`, puis relire le diff face aux invariants ci-dessus. Un test qui échoue se signale, il ne se saute pas.
- **Migration, droits d'accès, paiement, envoi réel, secret** : jamais sans l'accord explicite de Florian.
- Branches `feature/<court>` ou `fix/<court>`. Jamais de push direct sur `main`.

**Maestro** (délégation entre agents, reprise d'un chantier) s'active sur la machine de Florian, pas dans ce dépôt. S'il est disponible, `maestro pilot` dit s'il est actif ici. Sinon, travaille normalement, et n'active jamais un dépôt de ta propre initiative.

## Où ranger un doc

> Copie de la règle d'emplacement du standard de projet de Florian (`docs/standard-projet.md` de son dépôt privé), qui reste la source. Changer la source d'abord, recopier ensuite.

C'est la cible. Les docs actuels, à plat dans `docs/`, y sont encore à ranger : ne les déplace pas au passage d'une autre tâche.

```text
<repo>/
├── README.md              ← l'état du projet en une lecture (obligatoire)
├── CLAUDE.md              ← les règles du projet + l'en-tête de routage Hub ; importe AGENTS.md (obligatoire)
├── AGENTS.md              ← les règles pour tous les agents, dont la copie de cette règle (obligatoire)
├── CONTEXT.md             ← le vocabulaire du domaine, court ; renvoie à docs/glossary/
├── DESIGN.md              ← le design system et ses règles (si le repo en a un ; Viby le lit)
├── .viby/settings.json    ← les réglages de Viby
├── openspec/
│   ├── specs/             ← ce que l'app fait
│   ├── changes/           ← ce qu'on construit
│   │   └── archive/       ← les changes livrés
│   └── dropped/           ← les changes abandonnés
└── docs/
    ├── INDEX.md           ← la carte de toute la doc
    ├── product/
    │   ├── goals/         ← les Goals
    │   ├── outcomes/      ← les Résultats : ce qui change, et comment on le saura
    │   ├── problems/      ← les Problèmes, prouvés par des Retours
    │   ├── solutions/     ← les Solutions ; une Solution retenue devient un Change
    │   ├── bugs/          ← les Bugs
    │   ├── activities/    ← la story map : les activités
    │   └── releases/      ← la story map : les releases
    ├── feedbacks/         ← ce qu'une personne a dit, avec ses mots, qui, quand ; un fichier par Retour
    ├── research/          ← une question à creuser ; une fois tranchée, un renvoi vers l'ADR ou la Solution
    ├── architecture/      ← les ADR (décisions durables) et les choix techniques
    ├── design/            ← system/, screens/, reviews/
    ├── operations/        ← les runbooks vivants
    ├── actions/           ← les gestes hors code qu'une personne doit faire
    ├── debt/              ← ce que le code doit à celui qui le lira
    ├── meetings/          ← la préparation d'un point, puis ce qui s'y est dit
    ├── audit/             ← les synthèses de l'AUDIT de Viby
    ├── glossary/          ← le vocabulaire détaillé, un fichier par domaine
    └── archive/<famille>/ ← le périmé ; jamais lu par défaut

Un dossier = une famille.
Le périmé ne se supprime pas : il part dans docs/archive/<famille>/, avec le même
sous-chemin et le même nom de fichier qu'à l'origine.
Exemple : docs/design/screens/accueil.md → docs/archive/design/screens/accueil.md
L'ancien système (backlog, story map, roadmap) se reprend dans docs/product/,
puis part dans docs/archive/.
```
