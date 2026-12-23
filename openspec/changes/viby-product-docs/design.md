## Context

Voir `proposal.md` pour le pourquoi. Deux contraintes pèsent sur la façon de faire :

- la vision du produit est en cours de discussion : rien ici ne doit la supposer ;
- le repo est public : ni prix, ni propos de personne.

L'état du code a été lu le 2026-12-23 sur `main` (`7b26b5b`). La base et le site de production n'ont pas été vérifiés.

## Goals / Non-Goals

**Goals :** une destination par ancienne ligne, vérifiée dans le code ; des dossiers que Viby lit sans réglage.

**Non-Goals :** juger si une idée est bonne ; corriger une dette ; réécrire les docs techniques.

## Decisions

### D1. Trier par le code, pas par la case cochée

Une ligne est « déjà faite » seulement si un fichier le montre. Sinon elle reste ouverte. Recopier les cases telles
quelles aurait gardé des plans déjà livrés, comme le partage d'une ligue par QR code.

### D2. Le tableau du rangement

C'est la liste à relire. Le DEV crée ces fichiers, et recopie ce tableau dans `docs/product/README.md`.

**Déjà fait**

| Ancienne ligne | Preuve |
|---|---|
| Avatar utilisateur | `AuthService.uploadAvatar`, migration `032_propagate_user_avatar.sql` |
| Partage d'une ligue par lien / QR code | `LeagueJoin.tsx`, `InviteSheet.tsx` |
| Onglet Statistiques détaillées | `DetailedStatsPanel.tsx`, dans la ligue et l'événement |
| Modifier / supprimer un événement | `EventSettings.tsx` |
| ~91 tests cassés, et 27 tests aux mauvais mocks | la CI de `main` est verte ; les tests sautés deviennent la dette `skipped-tests` |
| Question « Avatar dès la prochaine itération ? » | l'avatar est livré |
| Dette A, écritures directes de l'ELO | déclencheurs de garde, migration `031_security_hardening.sql` |
| Dette C, code métier dans `packages/shared` | notée faite dans la liste |
| Dette G, fin du renommage `tournaments` | restent 2 mentions, voulues, dans `App.tsx` |
| Dette H, `verify-payment-session` | jeton et format vérifiés dans la fonction |
| Dette I, RPC périmées | `archive_anonymous_player` supprimée en migration 022, `propagate_user_pseudo` refaite en 026 |
| Tâche U3, CI verte sur `main` | dernière exécution réussie le 2026-12-23 |

**Problèmes (hypothèses, sans Retour) et Solutions `open`**

| Problème | Solution | Ancienne ligne |
|---|---|---|
| `evening-without-ending` : une soirée finit sans vainqueur net ni souvenir à partager | `knockout-bracket` | Brackets. Le mode « Bracket » se choisit déjà à la création, mais aucun tableau n'existe derrière |
| | `final-podium-image` | Podium final partageable |
| | `victory-animations` | Animations |
| `rivalry-hard-to-follow` : on suit mal ses rivalités dans le temps | `player-comparison` | Comparaison joueur vs joueur |
| | `match-history-filters` | Historique complet avec filtres |
| | `ranking-period-filters` | Filtres saison / période |
| | `elo-chart-per-context` | Évolution ELO en base, et profil par contexte. La base garde l'historique, mais `PlayerProfile.tsx` ne le lit pas encore |
| | `automatic-season-rotation` | G-quater |
| `ranking-closed-to-outsiders` : sans compte, on ne voit pas le classement | `public-rankings` | Classements publics, page événement publique |
| | `league-advanced-settings` | Règles ELO et visibilité |
| `context-hard-to-reach` : retrouver sa ligue ou un joueur demande trop de pas | `recent-contexts-menu` | Menu drawer |
| | `global-search` | Recherche globale |
| `paid-rights-fragile` : le droit payant dépend du retour sur la page de paiement | `stripe-webhook` | Webhook Stripe |
| | `premium-badge` | Badge Premium. Présent sur le profil et le menu, absent du classement |
| | `recurring-subscription` | Abonnements récurrents |
| | `league-size-cap` | G-quinquies |
| `account-cannot-be-deleted` : on ne peut pas supprimer son compte | `account-deletion` | Suppression de compte avec anonymisation |

**Dettes (`docs/debt/`)**

| Dette | Ancienne ligne |
|---|---|
| `league-context-too-wide` | B, avec son plan `docs/context-facade.md` |
| `two-design-systems` | D ; recoupe la Solution `viby-design-system`, à citer |
| `giant-pages` | E : `RecordMatch` 1426 lignes, `CreateEvent` 902, `EventDashboard` 1026, `LeagueDashboard` 541 |
| `mobile-screens-on-fixtures` | F : 10 écrans sur 15 |
| `event-lifecycle-not-shared` | G-bis |
| `league-type-unused` | G-ter |
| `services-without-tests` | Tests directs des services, et mesure de la couverture |
| `skipped-tests` | Vue pendant ce tri : des suites entières sont en `describe.skip` |

**Tâches (`docs/tasks/`)**

| Tâche | Ancienne ligne |
|---|---|
| `e2e-supabase-secrets` | U1. Le workflow de nuit est aussi désactivé par GitHub, à réactiver |
| `stripe-allowed-prices` | U2. État non vérifiable depuis le repo |
| `protect-main-branch` | U4. `main` n'est pas protégée |

**Recherches (`docs/research/`)**

| Recherche | Ancienne ligne |
|---|---|
| `long-term-ideas` : lesquelles servent la vision ? | Les 14 idées du « Backlog long terme », moins la page événement publique, déjà dans `public-rankings` |
| `anonymous-account-limit` | Question 1 |
| `push-for-accounts-only` | Question 3 |
| `export-before-claim` | Question 4 |
| `public-results-privacy` | Question 5 |

La vision, les personas et les métriques visées restent dans la roadmap archivée. La carte « 🎯 STRAT » les lira.

### D3. Les idées long terme dans une seule Recherche

Treize Solutions de plus noieraient l'arbre, et la vision peut en rendre la moitié sans objet. Écarté : une Solution
par idée.

### D4. Le contenu des nouveaux fichiers

Chaque fichier suit la forme que lit Viby (`status`, `problem`, `date`). Solutions et Problèmes finissent par
« Repris de l'ancienne roadmap le <date>. Aucun Retour ne le prouve encore. » `release`, `activity`, `outcome` et
`changes` ne sont pas écrits : ce sont des choix de Florian.

### D5. L'archive garde les anciens fichiers

`git mv` vers `docs/archive/roadmap.md` et `docs/archive/tech-debt.md`, avec une ligne en tête qui dit la date et où
regarder maintenant. Écarté : les supprimer.

## Risks / Trade-offs

- [Une ligne « déjà faite » l'est mal ou à moitié] → sa preuve est dans le tableau ; le DEV relit chaque fichier cité.
- [Les Problèmes sont écrits à partir de Solutions, à l'envers de Viby] → chacun se dit hypothèse ; le TRIAGE et
  l'EXPLORE les corrigent.
- [Ce change attend un Résultat, donc la vision] → le reste peut être codé et fusionné avant ; seule l'archive attend.

## Migration Plan

Un seul lot de fichiers Markdown. Retour en arrière : annuler le commit. Aucun effet sur l'app.
