## 1. Mettre les données à l'abri

- [ ] 1.1 Relancer la base Supabase (geste de Florian) ; fini quand le projet n'est plus en pause
- [ ] 1.2 Vérifier que c'est bien la base du site, en comparant son adresse à `VITE_SUPABASE_URL` dans Vercel ; fini quand les deux sont identiques
- [ ] 1.3 Copier la structure, les données, les comptes et les fichiers hors du dépôt ; fini quand le nombre de lignes de chaque table et le nombre de fichiers sont identiques des deux côtés

## 2. Préparer le site

- [x] 2.1 Écrire `apps/web/scripts/check-hosting.mjs`, un contrôle par scénario testable sans compte ; fini quand il échoue avec le réglage par défaut de Cloudflare
- [x] 2.2 Écrire `apps/web/wrangler.jsonc` ; fini quand le script passe sur le site servi en local
- [ ] 2.3 Lancer ce contrôle dans la CI ; fini quand il est vert sur la PR et que le `package-lock.json` de la racine n'a pas changé
- [x] 2.4 Mettre à jour `docs/deployment.md`, `docs/supabase.md`, `docs/auth-identity.md` et `README.md` ; fini quand la bascule et le retour en arrière s'y lisent pas à pas

## 3. Mettre en ligne sur une adresse provisoire

- [ ] 3.1 Relier le dépôt au compte Cloudflare choisi, avec les variables `VITE_*` (accord de Florian) ; fini quand un push sur `main` met le site à jour
- [ ] 3.2 Ajouter l'adresse provisoire aux Redirect URLs de Supabase ; fini quand le lien reçu par email ramène sur cette adresse

## 4. Basculer le domaine

- [ ] 4.1 Ajouter le domaine à Cloudflare et comparer chaque enregistrement DNS, emails compris ; fini quand la liste est identique
- [ ] 4.2 Changer les serveurs de noms (geste de Florian) ; fini quand le domaine est actif dans Cloudflare et que Vercel sert toujours le site
- [ ] 4.3 Attacher le domaine au Worker (accord de Florian) ; fini quand le script passe sur le domaine
- [ ] 4.4 Après deux semaines sans incident, retirer `vercel.json` et le projet Vercel (accord de Florian) ; fini quand un push ne déclenche plus que Cloudflare

## 5. L'agent vérifie

- [x] 5.1 Lancer `npm run lint`, `npm run test -- --run` et `npm run build` ; fini quand tout passe
- [ ] 5.2 Rejouer dans un navigateur l'accueil, un lien d'invitation, le rechargement et le mode hors ligne ; fini quand les quatre passent sur l'adresse provisoire
- [x] 5.3 Chercher un secret dans `apps/web/dist` ; fini quand la recherche ne trouve aucune clé

## 6. Un humain vérifie

- [ ] 6.1 Sur l'adresse provisoire, se connecter par email depuis un téléphone, créer un événement et saisir un match ; fini quand le match apparaît sur un second téléphone
- [ ] 6.2 Refaire le même parcours sur le domaine après la bascule
