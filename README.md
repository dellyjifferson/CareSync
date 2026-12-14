# CareSync

CareSync est une application web de gestion médicale réalisée dans le cadre du projet final du cours React JS. Elle vise à offrir une interface claire pour consulter les informations liées aux patients, aux consultations et aux prescriptions.

## Fonctionnalités

- Connexion par adresse courriel et mot de passe, session conservée après rechargement de la page et déconnexion depuis la barre supérieure.
- Accès selon le rôle : le menu et les pages s’adaptent au rôle de la personne connectée (administrateur, médecin ou secrétaire).
- Gestion des comptes réservée à l’administrateur : liste des utilisateurs avec recherche et filtre par rôle, création, modification (nom, courriel, rôle, mot de passe) et suppression.
- Tableau de bord en français avec la date du jour, un message d’accueil personnalisé et des indicateurs de suivi.
- Aperçu des consultations récentes et suivi des rendez-vous sur le tableau de bord.
- Recherche dans les consultations affichées sur l’accueil, par nom de patient, identifiant, médecin ou motif.
- Gestion des consultations et des rendez-vous : consultation des dossiers et fiches détaillées, filtres (patient, date, statut) et pagination, ajout, modification, confirmation/annulation et suppression avec persistance locale, liaison directe entre rendez-vous et consultation, et prévention automatique des conflits d’horaires.
- Gestion des prescriptions liées aux consultations : consultation (liste, fiche détaillée, recherche par nom de patient et filtre par statut), impression d’ordonnance, ajout, modification et suppression avec persistance locale.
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
| Prescriptions               |       ✅       |   ✅    |     —      |
| Utilisateurs (comptes)      |       ✅       |    —    |     —      |

Les règles d’accès sont définies à un seul endroit : `src/data/usersData.js` (`PAGE_ACCESS`). Un administrateur ne peut ni supprimer son propre compte ni modifier son propre rôle.

### Comptes de départ

| Rôle           | Courriel                 | Mot de passe    |
| -------------- | ------------------------ | --------------- |
| Administrateur | `admin@caresync.ht`      | `admin123`      |
| Médecin        | `medecin@caresync.ht`    | `medecin123`    |
| Secrétaire     | `secretaire@caresync.ht` | `secretaire123` |

> **État du projet :** l’authentification, la gestion des comptes, le module Consultations & Rendez-vous et le module Prescriptions sont fonctionnels, avec des données enregistrées dans le navigateur (`localStorage`). L’indicateur « Patients suivis » reste encore statique, les sections Patients et Équipe médicale sont en préparation et la connexion à l’API backend reste à faire (les mots de passe seront alors vérifiés et chiffrés côté serveur).

## Technologies

- React 19
- Vite
- JavaScript et CSS
- API prévue : Node.js, Express et MySQL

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

L’API est prévue à l’adresse `http://localhost:3000/api`. Son démarrage nécessite le serveur backend, les dépendances correspondantes et une base MySQL `gestion_hopital`. XAMPP peut être utilisé pour démarrer MySQL et importer le fichier SQL fourni avec le backend. **L’interface actuelle n’envoie pas encore de requêtes à cette API.**

## Équipe du projet

- Jean Jifferson Delly — Coordinateur du projet et responsable de l’intégration frontend
- Angie-Reyna Leddycia Saint-Vil — Authentification et utilisateurs (connexion, déconnexion, gestion des comptes et accès selon le rôle : administrateur, médecin, secrétaire)
- Louis Dülze Hkloë Sassie Shaikelta — Gestion des prescriptions (consulter, ajouter, modifier et supprimer les prescriptions liées aux consultations)
- Giorvanny Carvens Gervais
- Bradley Djamy Joseph — Page Consultations & Rendez-vous (création, consultation, modification, suppression, filtrage, liaison rendez-vous/consultation et détection des conflits d’horaires)
- Samuel Petiote
