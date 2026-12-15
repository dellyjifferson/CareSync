// Rôles tels qu'ils sont enregistrés dans la base, et leur nom affiché.
export const ROLES = {
  Administrateur: 'Administrateur',
  Medecin: 'Médecin',
  Secretaire: 'Secrétaire',
}

// Ce que chaque rôle a le droit de faire dans l'interface.
// Tout le monde peut consulter les pages, ajouter/modifier un patient
// et planifier une consultation (rendez-vous).
//  - actesMedicaux : saisir poids, taille et diagnostic, modifier une consultation,
//    ajouter et modifier des prescriptions
//  - supprimer : supprimer patients, consultations et prescriptions
//  - gererUtilisateurs : accéder à la page des comptes
const DROITS = {
  Administrateur: ['actesMedicaux', 'supprimer', 'gererUtilisateurs'],
  Medecin: ['actesMedicaux'],
  Secretaire: [],
}

export function peut(utilisateur, droit) {
  return DROITS[utilisateur.role]?.includes(droit) ?? false
}
