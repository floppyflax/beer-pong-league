# Documentation Beer Pong League

Documentation technique et produit de l'application Beer Pong League. Ce dossier centralise tout ce qu'il faut savoir pour contribuer, déployer et opérer le projet.

## Sommaire

- [Getting Started](./getting-started.md) — prérequis, installation, premier lancement local.
- [Architecture](./architecture.md) — stack, arborescence, modèle de données Supabase, inventaire des composants, contrats API.
- [Product Context](./product-context.md) — règles de codage, patterns, anti-patterns (TypeScript, React, Supabase, DS Arcade).
- [Brand Kit Everything ELO](./brand-kit-everything-elo.md) — identité de marque, palette hex canonique, typo, déclinaisons tonales.
- [Design System](./design-system.md) — lexique des composants (badge/chip/pill/avatar/card/row) + cartographie des incohérences UI/UX.
- [Authentification & identité](./auth-identity.md) — flow anonyme → OTP → merge, comptes de test dev, configuration des providers.
- [Paiements Stripe](./payments.md) — setup Stripe, Price IDs, edge functions checkout/verify, cartes de test.
- [Supabase](./supabase.md) — projet Supabase, nouvelles clés `sb_publishable_*`, variables d'environnement, déploiement edge functions.
- [Testing](./testing.md) — stratégie, Vitest, Playwright, commandes et guide manuel.
- [Context facade](./context-facade.md) — plan pour découper `LeagueContext` (chantier B de la tech debt).
- [Déploiement](./deployment.md) — Vercel (prod + preview), passage à Cloudflare, variables d'env, domaine `beer-pong-elo.com`.
- [Roadmap](./roadmap.md) — vision, personas, fonctionnalités livrées, en cours et backlog.
- [Tech debt](./tech-debt.md) — chantiers en attente après l'audit de mai 2026 + tâches admin (CI secrets, branch protection, Supabase env vars).
- [Archive BMAD legacy](./archive/bmad-legacy/) — snapshots produit de l'ère BMAD (jan–fév 2026), non maintenus.

## Projet en un coup d'œil

Application web (React 18 + TypeScript + Vite) de gestion de ligues et tournois de beer-pong avec classement ELO. Backend Supabase (Auth, Postgres, Edge Functions). Paiement premium via Stripe. Hébergement Vercel. Mode offline-first avec fallback `localStorage`.
