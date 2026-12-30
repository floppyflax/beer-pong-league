# Reprendre la première soirée dans la nouvelle app

## Why

Le site actuel garde ses données chez Supabase. Florian veut les sortir de là pour ne plus dépendre que de Cloudflare, sans réécrire un site que la nouvelle app doit remplacer.

La base a été lue le 2026-12-30. Tout date de mai 2026 :

| Contenu | Matchs | Joueurs | Comptes qui ont saisi |
| --- | --- | --- | --- |
| La soirée du 23 mai | 51 | 44 | 14 |
| Un événement de préparation, du 17 au 23 mai | 29 (dont 27 dans une ligue de 7 joueurs) | 10 | 1 par jour |
| Des essais | 3 | 10 | 1 par événement |

Une seule soirée a servi à un vrai groupe. C'est elle qui a de la valeur.

## What Changes

- **La soirée devient un groupe** dans la nouvelle app, avec ses joueurs et ses matchs de beer pong.
- **Chaque joueur retrouve sa place par le lien du groupe**, comme pour tout joueur ajouté sans l'app. Aucun email n'est repris.
- **Un script fait la reprise** à partir de la copie de l'ancienne base. Il tourne sur l'ordinateur de Florian, jamais dans la CI.
- **Le site actuel garde Supabase** jusqu'à son remplacement par la nouvelle app. Supabase s'éteint ensuite.

## Capabilities

### New Capabilities

- `legacy-import` : transformer la copie de l'ancienne base en un groupe de la nouvelle app.

### Modified Capabilities

Aucune.

## Impact

- Nouveau script et ses tests dans `server/`, avec des données inventées.
- Aucun changement dans les écrans, les adresses du serveur, ses migrations ni `supabase/`.

## Décisions

| Question | Décision | Qui, quand |
| --- | --- | --- |
| Que deviennent les données de Supabase ? | Reprises dans la nouvelle app ; le site actuel garde Supabase jusqu'à son remplacement | Florian, 2026-12-30 |
| Quels matchs reprendre ? | La soirée du 23 mai seule | Proposé par l'agent, à valider |
| Reprend-on les emails ? | Non : chacun reprend sa place par le lien | Proposé par l'agent, à valider |
| Reprend-on les photos ? | Non : la nouvelle app n'en a pas encore. Elles restent dans la copie | Proposé par l'agent, à valider |

## Hors périmètre

- Mettre en ligne le serveur de la nouvelle app. La reprise attend cette étape.
- Reprendre les paiements, les badges et les anciens points.
- Éteindre Supabase, ou y supprimer quoi que ce soit.

## Risques

- **Le classement ne sera pas celui de la soirée.** Les points sont recalculés avec le rythme d'un groupe, plus lent que celui d'une soirée. L'ordre des joueurs peut changer un peu.
- **La saison de mai est déjà finie.** Les saisons partent de la date de création du groupe, ici le 23 mai : le groupe s'ouvrira sur une saison en cours sans partie, et la soirée se lira dans la première.
- **La copie contient des données personnelles.** Ni elle, ni le fichier produit par le script n'entrent dans ce dépôt, qui est public.
