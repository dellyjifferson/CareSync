# CareSync

CareSync est une application web de gestion médicale réalisée dans le cadre du projet final du cours React JS. Elle vise à offrir une interface claire pour consulter les informations liées aux patients, aux consultations et aux prescriptions.

## Fonctionnalités

- Page d’accueil publique CareSync avant l’authentification, avec accès au formulaire de connexion.
- Connexion par nom d’utilisateur et mot de passe vérifiés par l’API; une nouvelle connexion est nécessaire après rechargement de la page.
- Affichage ou masquage du mot de passe pendant la saisie.
- Accès selon le rôle : le menu et les pages s’adaptent au rôle de la personne connectée (administrateur, médecin ou secrétaire).
- Gestion des patients : liste issue de l’API, recherche, tri par ordre alphabétique ou date d’enregistrement, pagination, ajout, fiche détaillée, modification et suppression.
- Raccourci « Nouvelle consultation » depuis une fiche patient; le patient et son téléphone sont préremplis, et les médecins sont chargés depuis l’API.
- Gestion des comptes réservée à l’administrateur : liste des comptes de la base, recherche et filtre par rôle, création, modification (nom d’utilisateur, rôle, mot de passe) et suppression.
- Tableau de bord en français avec la date du jour, un message d’accueil personnalisé et des indicateurs de suivi.
- Aperçu des consultations récentes et suivi des rendez-vous sur le tableau de bord.
- Recherche dans les consultations affichées sur l’accueil, par nom de patient, identifiant, médecin ou motif.
- Gestion des consultations : consultation et ajout par les médecins et secrétaires; modification et suppression réservées aux administrateurs. Les consultations sont reliées à l’API.
- Gestion des rendez-vous liés aux consultations, avec vérification des conflits d’horaires. Les rendez-vous sont persistés localement dans le navigateur.
- Gestion des prescriptions liées aux consultations : consultation, recherche, impression et ajout par les médecins et secrétaires; modification et suppression réservées aux administrateurs. Les prescriptions sont reliées à l’API.
- Notifications instantanées (toasts), centre d’activité récente dans la barre supérieure et boîtes de confirmation intégrées pour les actions sensibles (déconnexion, suppression, modifications non enregistrées).
- Navigation adaptée aux écrans mobiles et aux ordinateurs.
- Interface construite avec des composants React réutilisables et le logo CareSync.

### Rôles et accès

| Page                        | Administrateur | Médecin | Secrétaire |
| --------------------------- | :------------: | :-----: | :--------: |
| Vue d’ensemble              |       ✅       |   ✅    |     ✅     |
| Patients                    |       ✅       |   ✅    |     ✅     |
| Consultations & Rendez-vous |       ✅       |   ✅    |     ✅     |
| Équipe médicale             |       ✅       |   ✅    |     ✅     |
| Prescriptions               |       ✅       |   ✅    |     ✅     |
| Utilisateurs (comptes)      |       ✅       |    —    |     —      |

Les médecins et secrétaires (rôle utilisé pour les infirmières) peuvent consulter et créer des dossiers patients, consultations, rendez-vous et prescriptions. La modification et la suppression de ces éléments sont réservées aux administrateurs. La confirmation et l’annulation des rendez-vous ainsi que la gestion des comptes sont également réservées aux administrateurs.

Les règles d’accès aux pages sont définies dans `src/data/usersData.js` (`PAGE_ACCESS`). Ces restrictions sont appliquées dans l’interface frontend seulement. L’API actuelle ne vérifie pas le rôle de l’utilisateur sur ses routes CRUD; une autorisation côté backend est nécessaire pour empêcher les appels directs à ces routes. Un administrateur ne peut ni supprimer son propre compte ni modifier son propre rôle.

### Comptes et mots de passe

La connexion utilise les comptes de la table `utilisateur` de la base MySQL via l’API. Les noms d’utilisateur des comptes de test ci-dessous correspondent aux valeurs visibles dans la base fournie.

| Rôle           | Nom d’utilisateur | Mot de passe |
| -------------- | ----------------- | ------------ |
| Administrateur | `admin`           | Géré dans la base locale |
| Médecin        | `med`              | Géré dans la base locale |
| Secrétaire     | `secretaire`       | Géré dans la base locale |

> **Important :** les mots de passe ne sont pas consignés dans le dépôt. Utiliser les mots de passe configurés dans la base locale; créer des mots de passe distincts et robustes avant tout déploiement. Le champ de connexion attend `nomUtilisateur` (pas une adresse courriel) et `motPasse`. L’API ne renvoie pas de jeton de session; il faut se reconnecter après un rechargement de page. La liste des comptes ne renvoie pas les mots de passe.

## Technologies

- React 19
- Vite
- JavaScript et CSS
- API backend : Node.js, Express et MySQL

## Démarrer l’interface

Prérequis : Node.js et npm.

```bash
npm install
npm run dev
```

Vite affiche l’adresse locale à ouvrir dans le navigateur, généralement [http://localhost:5173](http://localhost:5173).

### Vérifications

```bash
npm run lint
npm run build
```

Pour prévisualiser le build de production :

```bash
npm run preview
```

## API et base de données

L’API est disponible à l’adresse `http://localhost:3000/api`. Son démarrage nécessite le serveur backend, les dépendances correspondantes et une base MySQL `gestion_hopital`. XAMPP peut être utilisé pour démarrer MySQL et importer le fichier SQL fourni avec le backend.

Les modules du frontend se trouvent dans `src/api/`. Ils utilisent les routes existantes, vérifient les réponses et affichent les erreurs retournées par le serveur. Le frontend ne crée pas de route ni de base de données.

Routes utilisateurs intégrées :

- `POST /api/utilisateurs/login` — authentifier un compte avec `nomUtilisateur` et `motPasse`.
- `GET /api/utilisateurs` — charger les comptes sans renvoyer les mots de passe.
- `POST /api/utilisateurs` — créer un compte avec `nomUtilisateur`, `motPasse` et `role`.
- `PUT /api/utilisateurs/:Id_Utilisateur` — modifier un nom d’utilisateur ou un rôle; le mot de passe est facultatif.
- `DELETE /api/utilisateurs/:Id_Utilisateur` — supprimer un compte.

Les patients utilisent `GET /api/patients`, `GET /api/patients/:Id_Patient`, `POST /api/patients`, `PUT /api/patients/:Id_Patient` et `DELETE /api/patients/:Id_Patient`. Les consultations et prescriptions sont également lues et gérées via leurs routes API existantes.

### État du projet

L’authentification, la gestion des utilisateurs, les patients, les consultations et les prescriptions sont reliés à l’API. Les rendez-vous restent enregistrés localement dans le navigateur. Les droits de modification/suppression affichés dans l’interface ne remplacent pas une validation des permissions côté serveur.

## Équipe du projet

- Jean Jifferson Delly — Coordinateur du projet et responsable de l’intégration frontend
- Angie-Reyna Leddycia Saint-Vil — Authentification et utilisateurs (connexion, déconnexion, gestion des comptes et accès selon le rôle : administrateur, médecin, secrétaire)
- Louis Dülze Hkloë Sassie Shaikelta — Gestion des prescriptions (consulter, ajouter, modifier et supprimer les prescriptions liées aux consultations)
- Jiorvany Carvens W. Gervais - Gestion des patients — fiches patients, formulaires, recherche et opérations de création, modification et suppression.
- Bradley Djamy Joseph — Page Consultations & Rendez-vous (création, consultation, modification, suppression, filtrage, liaison rendez-vous/consultation et détection des conflits d’horaires)
- Samuel Petiote
