# CareSync

CareSync est une application web de gestion médicale réalisée dans le cadre du projet final du cours React JS. Elle vise à offrir une interface claire pour consulter les informations liées aux patients, aux consultations et aux prescriptions.

## Fonctionnalités actuelles

- Tableau de bord en français avec la date du jour et des indicateurs de suivi.
- Aperçu des consultations récentes et des rendez-vous.
- Recherche dans les consultations affichées, par nom de patient, identifiant, médecin ou motif.
- Navigation adaptée aux écrans mobiles et aux ordinateurs.
- Interface construite avec des composants React réutilisables et le logo CareSync.

> **État du projet :** il s’agit actuellement d’une maquette visuelle. Les indicateurs et consultations affichés sont des données fictives. L’authentification, les opérations de gestion (création, modification et suppression) et la connexion à l’API ne sont pas encore implémentées.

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

Le guide [`guide_utilisation_API.md`](./guide_utilisation_API.md) documente les endpoints de l’API de gestion hospitalière : utilisateurs et authentification, patients, consultations et prescriptions.

L’API est prévue à l’adresse `http://localhost:3000/api`. Son démarrage nécessite le serveur backend, les dépendances correspondantes et une base MySQL `gestion_hopital`. XAMPP peut être utilisé pour démarrer MySQL et importer le fichier SQL fourni avec le backend. Le guide contient les étapes détaillées. **L’interface actuelle n’envoie pas encore de requêtes à cette API.**

## Équipe du projet

- Jean Jifferson Delly — Coordinateur du projet et responsable de l’intégration frontend
- Angie-Reyna Saint Vil
- Dülze Shaikelta Sassie Louis
- Giorvanny Carvens Gervais
- Bradley Djamy Joseph
- Samuel Petiote
