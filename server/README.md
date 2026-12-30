# Serveur de la nouvelle app

Il garde les groupes, leurs joueurs et leurs parties, et calcule leurs classements. C'est un Worker Cloudflare avec une base D1 (du SQLite).

**Il n'est pas en ligne.** Il tourne sur ton ordinateur, sans compte Cloudflare. Le site actuel ne s'en sert pas : il garde Supabase.

## Lancer

Il faut Node 22 ou plus récent. Depuis ce dossier :

```bash
npm install
echo "BETTER_AUTH_SECRET=$(openssl rand -hex 32)" > .dev.vars   # une fois ; ignoré par Git
npm run dev                                                      # http://localhost:8787/health
```

La base locale est dans `.wrangler/`. Supprimer ce dossier repart d'une base vide.

## Vérifier

```bash
npm run typecheck
npm test
```

Les tests envoient de vraies demandes au serveur, sur une vraie base locale. Chaque fichier de test a la sienne.

## Le code

| Fichier | Rôle |
|---|---|
| `src/index.ts` | Les adresses, et l'ordre des vérifications |
| `src/session.ts` | L'identité d'un téléphone, sans compte (Better Auth) |
| `src/member.ts` | La porte d'entrée d'un groupe : qui est cette personne ici |
| `src/groups.ts` | Groupes, joueurs, lien d'invitation |
| `src/sheets.ts` | Jeux créés par un groupe |
| `src/games.ts` | Parties, historique, classement, saisons |
| `src/body.ts` | La forme des demandes acceptées |
| `src/refusal.ts` | La liste des raisons de refus |
| `legacy/` | La reprise des anciens matchs, une seule fois |

Le calcul du classement et des saisons n'est pas ici : il vient de `packages/shared/src/games/`, comme dans l'app. Ses règles sont dans [`docs/architecture.md`](../docs/architecture.md#saisons-dun-groupe-nouvelle-app).

## Les adresses

L'app ouvre une identité avec `POST /api/auth/sign-in/anonymous`. La réponse la donne dans l'en-tête `set-auth-token`, à renvoyer ensuite dans `Authorization: Bearer …`. Les cookies ne comptent pas. Un navigateur ou un script Node doit aussi envoyer l'en-tête `Origin` pour cette première demande.

| Adresse | Ce qu'elle fait |
|---|---|
| `GET /groups` · `POST /groups` | Mes groupes · en créer un |
| `GET /invitations/:token` · `POST /invitations/:token` | Voir un groupe par son lien · le rejoindre |
| `GET /groups/:groupId` | Ouvrir un groupe : joueurs, jeux créés, lien |
| `POST …/players` · `PATCH …/players/:playerId` | Ajouter · renommer un joueur |
| `POST …/players/:playerId/release` | Libérer une place (admin) |
| `POST …/invitation` | Remplacer le lien (admin) |
| `POST …/sheets` | Créer un jeu |
| `GET …/games` | L'historique, 50 parties à la fois (`?sheetId=`, `?before=`) |
| `PUT …/games/:gameId` | Saisir une partie, avec un identifiant choisi par le téléphone |
| `PATCH …/games/:gameId` · `DELETE …/games/:gameId` · `POST …/games/:gameId/restore` | Corriger · retirer · rétablir (auteur ou admin) |
| `GET …/rankings/:sheetId` | Le classement d'un jeu et sa saison en cours (`?title=` pour un jeu de société) |
| `GET …/rankings/:sheetId/seasons` | Les saisons finies d'un jeu, la plus récente d'abord (`?title=` aussi). Le champion est à la place 1, un nouveau venu a la place `null` |

Un refus répond `{ "reason": "name-taken" }`. L'app traduit la raison ; elle ne l'affiche jamais telle quelle.

## Règles à tenir

- **Toute adresse d'un groupe** se déclare dans `group` ou `games`, derrière `requireMember`. Chaque requête SQL filtre aussi sur `group_id`. `test/access.test.ts` appelle chaque adresse avec une personne extérieure et échoue s'il en manque une.
- **Une règle d'unicité** se met dans la base, pas seulement dans le code.
- **Une partie retirée** garde sa ligne, avec une date de retrait.

## Reprendre les anciens matchs

`legacy/` transforme la copie de l'ancienne base en groupes. Il sert une fois, puis s'efface. Le plan est dans `openspec/changes/import-first-party/`.

```bash
node legacy/import.mjs ~/copie.csv event <identifiant> ~/soiree.sql
npx wrangler d1 execute DB --local --file ~/soiree.sql
```

Il n'envoie rien : il écrit un fichier SQL et affiche un résumé, avec le lien privé du groupe. La copie et ce fichier contiennent de vrais noms : ils restent hors du dépôt. Envoyer le fichier deux fois ne crée pas de doublon.

**L'admin prend sa place avant de partager le lien.** Si une autre personne la prend, l'app ne permet pas de la récupérer.

## Changer la base

1. Ajouter un fichier numéroté dans `migrations/`. Ne jamais modifier un fichier déjà fusionné.
2. `npm test` l'applique sur une base vide, `npm run dev` sur la base locale.

Après une mise à jour de Better Auth, `test/schema.test.ts` échoue si elle demande une nouvelle table ou une nouvelle colonne : il faut alors l'ajouter dans une migration.
