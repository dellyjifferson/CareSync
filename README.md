# CareSync

CareSync est une application web de gestion médicale réalisée pour le projet final du cours React JS. Elle se connecte à l’API « Gestion Hôpital » fournie (Node.js, Express, MySQL) pour gérer les patients, les consultations, les rendez-vous, les prescriptions et les comptes utilisateurs.

Le code reste volontairement au niveau du cours : composants, props, `useState`, `useEffect`, événements (`onClick`, `onChange`, `onSubmit`), `map` et `filter`, mises à jour immuables avec le spread `...`. Tous les appels à l’API sont regroupés dans un seul fichier, `src/api.js`.

## Fonctionnalités

1. **Authentification et utilisateurs** : connexion et déconnexion, menu adapté au rôle, gestion des comptes par l’administrateur (création, modification avec mot de passe facultatif, suppression, recherche, filtre par rôle).
2. **Gestion des patients** : liste, recherche (nom, téléphone, email), filtre par sexe, ajout, modification, suppression et fiche patient avec l’historique de ses consultations.
3. **Consultations et rendez-vous** : création et modification reliées à un patient, filtres par texte, par période (à venir / passées) et par date exacte. Un **rendez-vous est une consultation dont la date est dans le futur** ; il est enregistré dans l’API comme les autres consultations.
4. **Prescriptions** : ajout, modification et suppression des prescriptions liées à une consultation, recherche, filtre par consultation et impression de l’ordonnance d’une consultation.
5. **Intégration et sécurité** : messages d’erreur lisibles (serveur injoignable, erreur de base de données masquée, suppression bloquée par des données liées), validation des formulaires, accès selon le rôle.

Le tableau de bord (Accueil) affiche les chiffres clés, les prochains rendez-vous et les dernières consultations.

## Rôles et droits

| Action                                                       | Administrateur | Médecin | Secrétaire |
| ------------------------------------------------------------ | :------------: | :-----: | :--------: |
| Voir l’accueil, les patients, les consultations, les prescriptions |       ✅       |   ✅    |     ✅     |
| Ajouter et modifier un patient                               |       ✅       |   ✅    |     ✅     |
| Planifier une consultation / un rendez-vous                  |       ✅       |   ✅    |     ✅     |
| Saisir poids, taille et diagnostic ; modifier une consultation |       ✅       |   ✅    |     —      |
| Ajouter et modifier une prescription                         |       ✅       |   ✅    |     —      |
| Supprimer (patient, consultation, prescription)              |       ✅       |    —    |     —      |
| Gérer les comptes utilisateurs                               |       ✅       |    —    |     —      |

Les règles sont écrites à un seul endroit : `src/roles.js`. Un administrateur ne peut ni supprimer son propre compte ni changer son propre rôle.

> Ces règles remplacent celles de la première version, où médecins et secrétaires créaient tout et où seul l’administrateur modifiait. Désormais, seuls les médecins (et l’administrateur) saisissent les informations médicales.

## Démarrage

Prérequis : Node.js, npm et un serveur MySQL (par exemple XAMPP).

1. **Base de données** : démarrer MySQL, puis importer le script du professeur [`base-de-donnees/gestion_hopital.sql`](base-de-donnees/gestion_hopital.sql) (dans phpMyAdmin : onglet **Importer**). Le script crée lui-même la base `gestion_hopital`, ses quatre tables et trois comptes de test. Si la base existe déjà, la supprimer avant l’import, sinon la création des tables échoue.
2. **API** : dans le dossier de l’API (`api-gestion-hopital`) :

   ```bash
   npm install
   npm start
   ```

   L’API écoute sur `http://localhost:3000/api`. Ses paramètres MySQL (hôte `localhost`, utilisateur `root`, mot de passe vide) se trouvent dans son fichier `db.js`.

3. **Interface** : dans ce dossier :

   ```bash
   npm install
   npm run dev
   ```

   Ouvrir l’adresse affichée par Vite, en général [http://localhost:5173](http://localhost:5173).

Vérifications : `npm run lint` et `npm run build`.

### Comptes de test

La connexion utilise les comptes de la table `utilisateur` : le **nom d’utilisateur** (pas une adresse email) et son mot de passe. Le script SQL crée `admin` (Administrateur), `med` (Médecin) et `secretaire` (Secrétaire) ; leurs mots de passe sont dans le script.

## Organisation du code

```
base-de-donnees/
└── gestion_hopital.sql   Script du professeur (base, tables, comptes de test)
src/
├── api.js            Tous les appels à l’API (fetch) et la gestion des erreurs
├── roles.js          Noms des rôles et droits de chaque rôle (fonction peut)
├── dates.js          Formatage des dates et détection des rendez-vous à venir
├── App.jsx           Utilisateur connecté, page active et menu
├── App.css, index.css
└── components/
    ├── Login.jsx, Sidebar.jsx, Modal.jsx, Accueil.jsx
    ├── Patients.jsx, PatientForm.jsx, PatientFiche.jsx
    ├── Consultations.jsx, ConsultationForm.jsx
    ├── Prescriptions.jsx, PrescriptionForm.jsx
    └── Utilisateurs.jsx, UtilisateurForm.jsx
```

Chaque module suit le même modèle :

- **La page** (ex. `Patients.jsx`) charge les données avec `useEffect`, garde la liste dans un `useState`, applique la recherche et les filtres avec `filter`, et met à jour la liste localement après chaque ajout, modification ou suppression.
- **Le formulaire** (ex. `PatientForm.jsx`) est contrôlé : une seule fonction `changer` met à jour le champ modifié (`PrescriptionForm.jsx`, qui n’a que deux champs, utilise deux `useState`). Il valide les saisies et affiche les erreurs.

## Limites connues

Ces points viennent de l’API et de la base fournies, qui n’ont pas été modifiées :

- **Pas de session** : l’API ne renvoie pas de jeton. L’utilisateur connecté est gardé en mémoire, donc recharger la page oblige à se reconnecter.
- **Droits appliqués seulement dans l’interface** : les routes de l’API ne vérifient ni l’utilisateur ni son rôle, et CORS est ouvert à tous. N’importe qui peut appeler l’API directement. Une vraie application devrait vérifier les droits côté serveur.
- **Mots de passe en clair** dans la base. Il faudrait les hacher (par exemple avec bcrypt) côté serveur.
- **Erreurs SQL brutes** : l’API renvoie le message MySQL en cas d’erreur 500. L’interface le remplace par un message générique pour ne pas exposer la structure de la base.
- **Suppressions bloquées** : un patient qui a des consultations, ou une consultation qui a des prescriptions, ne peut pas être supprimé (clés étrangères). Il faut d’abord supprimer les éléments liés ; l’interface l’explique.
- **Prescriptions sans identifiant** : une prescription est reconnue par sa consultation et son texte. L’interface refuse donc deux prescriptions identiques pour la même consultation, sans tenir compte des majuscules ni des accents (comme la base).
- **Dates** : l’API renvoie les dates converties en UTC (`2026-12-08T05:00:00.000Z`). L’interface garde les 10 premiers caractères, ce qui donne la bonne date en Haïti (UTC−5).
- **Poids et taille vides** : l’API enregistre `0` si on lui envoie `null`, mais « non renseigné » si on lui envoie un texte vide. Le formulaire envoie donc la valeur telle qu’elle a été saisie, et traite un `0` déjà en base comme « non renseigné ».
- **Caractères acceptés** : les tables `patient`, `consultation` et `utilisateur` sont en `latin1`. Les accents français passent, mais un emoji provoque une erreur du serveur, y compris dans l’écran de connexion. Les longueurs maximales des champs du formulaire suivent celles des colonnes (par exemple 50 caractères pour l’email, 15 pour le téléphone d’une consultation).

## Équipe du projet

- Jean Jifferson Delly — Coordinateur du projet et responsable de l’intégration frontend
- Angie-Reyna Leddycia Saint-Vil — Authentification et utilisateurs (connexion, déconnexion, gestion des comptes et accès selon le rôle : administrateur, médecin, secrétaire)
- Louis Dülze Hkloë Sassie Shaikelta — Gestion des prescriptions (consulter, ajouter, modifier et supprimer les prescriptions liées aux consultations)
- Jiorvany Carvens W. Gervais - Gestion des patients — fiches patients, formulaires, recherche et opérations de création, modification et suppression.
- Bradley Djamy Joseph — Page Consultations & Rendez-vous (création, consultation, modification, suppression, filtrage et liaison rendez-vous/consultation)
- Samuel Petiote - Intégration, sécurité et tests — connecter l’interface à l’API, gérer les erreurs et validations, vérifier les accès et les données sensibles, puis tester le parcours complet.