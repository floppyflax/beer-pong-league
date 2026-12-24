## ADDED Requirements

### Requirement: Ouvrir le site par n'importe quel lien
L'hébergeur SHALL servir le site à toute adresse de page, sans redirection et sans changer l'adresse affichée.

#### Scenario: Lien d'invitation
- **WHEN** une personne ouvre directement `/event/abc/join`
- **THEN** le site s'ouvre et traite cette invitation
- **AND** l'adresse reste `/event/abc/join`

#### Scenario: Retour depuis l'email de connexion
- **WHEN** une personne arrive sur `/auth/callback` avec les paramètres de connexion
- **THEN** le site reçoit ces paramètres intacts

### Requirement: Ouvrir le site hors ligne
L'hébergeur SHALL répondre à `/index.html` et `/offline.html` sans redirection, pour que le téléphone puisse les garder.

#### Scenario: Plus de réseau
- **WHEN** une personne a déjà ouvert le site, perd le réseau et l'ouvre de nouveau
- **THEN** une page du site s'affiche, et non l'erreur du navigateur

### Requirement: Recevoir une nouvelle version
L'hébergeur SHALL faire revérifier `/sw.js` et la page d'accueil à chaque visite.

#### Scenario: Onglet resté ouvert pendant une mise en ligne
- **WHEN** un onglet ouvert demande un fichier de code que la nouvelle version n'a plus
- **THEN** le site se recharge une fois et affiche la nouvelle version

### Requirement: Aucun secret dans les fichiers servis
Les fichiers servis SHALL NOT contenir de clé secrète Stripe ni de clé `service_role` Supabase.

#### Scenario: Recherche dans les fichiers construits
- **WHEN** on cherche les valeurs `sk_live_`, `sk_test_`, `sb_secret_` et `service_role` dans `apps/web/dist`
- **THEN** aucune clé n'est trouvée
