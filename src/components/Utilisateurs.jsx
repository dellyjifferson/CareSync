import { useEffect, useState } from 'react'
import { ajouterUtilisateur, getUtilisateurs, modifierUtilisateur, supprimerUtilisateur } from '../api.js'
import { ROLES } from '../roles.js'
import Modal from './Modal.jsx'
import UtilisateurForm from './UtilisateurForm.jsx'

// Gestion des comptes (réservée à l'administrateur). L'API ne renvoie jamais les mots de passe.
function Utilisateurs({ utilisateur, onModifierCompte }) {
  const [comptes, setComptes] = useState([])
  const [chargement, setChargement] = useState(true)
  const [erreur, setErreur] = useState('')
  const [message, setMessage] = useState('')
  const [recherche, setRecherche] = useState('')
  const [filtreRole, setFiltreRole] = useState('')
  const [formulaireOuvert, setFormulaireOuvert] = useState(false)
  const [compteModifie, setCompteModifie] = useState(null) // null = nouveau compte

  useEffect(() => {
    getUtilisateurs()
      .then(setComptes)
      .catch((err) => setErreur(err.message))
      .finally(() => setChargement(false))
  }, [])

  function ouvrirFormulaire(compte) {
    setCompteModifie(compte)
    setFormulaireOuvert(true)
    setMessage('')
  }

  async function enregistrer(donnees) {
    const nomDejaPris = comptes.some(
      (c) =>
        c.Id_Utilisateur !== compteModifie?.Id_Utilisateur &&
        c.nomUtilisateur.toLowerCase() === donnees.nomUtilisateur.toLowerCase(),
    )
    if (nomDejaPris) {
      throw new Error('Ce nom d’utilisateur est déjà utilisé.')
    }

    if (compteModifie) {
      const compte = await modifierUtilisateur(compteModifie.Id_Utilisateur, donnees)
      setComptes(comptes.map((c) => (c.Id_Utilisateur === compte.Id_Utilisateur ? compte : c)))
      // Si l'administrateur modifie son propre nom, on met à jour le menu.
      if (compte.Id_Utilisateur === utilisateur.Id_Utilisateur) {
        onModifierCompte({ ...utilisateur, nomUtilisateur: compte.nomUtilisateur })
      }
      setMessage('Compte modifié avec succès.')
    } else {
      const compte = await ajouterUtilisateur(donnees)
      setComptes([...comptes, compte])
      setMessage('Compte créé avec succès.')
    }
    setErreur('')
    setFormulaireOuvert(false)
  }

  async function supprimer(compte) {
    if (!window.confirm(`Supprimer le compte « ${compte.nomUtilisateur} » ?`)) return
    try {
      await supprimerUtilisateur(compte.Id_Utilisateur)
      setComptes(comptes.filter((c) => c.Id_Utilisateur !== compte.Id_Utilisateur))
      setMessage('Compte supprimé.')
      setErreur('')
    } catch (err) {
      setMessage('')
      setErreur(err.message)
    }
  }

  const texte = recherche.trim().toLowerCase()
  const comptesAffiches = comptes.filter(
    (c) => c.nomUtilisateur.toLowerCase().includes(texte) && (filtreRole === '' || c.role === filtreRole),
  )

  return (
    <section>
      <header className="entete-page">
        <div>
          <h1>Utilisateurs</h1>
          <p className="texte-discret">{comptes.length} compte(s)</p>
        </div>
        <button className="btn btn-principal" type="button" onClick={() => ouvrirFormulaire(null)}>
          + Nouveau compte
        </button>
      </header>

      {message && <p className="alerte alerte-succes">{message}</p>}
      {erreur && <p className="alerte alerte-erreur">{erreur}</p>}

      <div className="filtres">
        <input
          type="search"
          placeholder="Rechercher un nom d’utilisateur…"
          value={recherche}
          onChange={(e) => setRecherche(e.target.value)}
        />
        <select value={filtreRole} onChange={(e) => setFiltreRole(e.target.value)}>
          <option value="">Tous les rôles</option>
          {Object.keys(ROLES).map((role) => (
            <option key={role} value={role}>
              {ROLES[role]}
            </option>
          ))}
        </select>
      </div>

      <div className="carte">
        {chargement && <p className="vide">Chargement…</p>}
        {!chargement && !erreur && comptesAffiches.length === 0 && <p className="vide">Aucun compte trouvé.</p>}
        {comptesAffiches.length > 0 && (
          <table>
            <thead>
              <tr>
                <th>N°</th>
                <th>Nom d’utilisateur</th>
                <th>Rôle</th>
                <th className="actions">Actions</th>
              </tr>
            </thead>
            <tbody>
              {comptesAffiches.map((compte) => (
                <tr key={compte.Id_Utilisateur}>
                  <td>#{compte.Id_Utilisateur}</td>
                  <td>
                    <strong>{compte.nomUtilisateur}</strong>
                    {compte.Id_Utilisateur === utilisateur.Id_Utilisateur && (
                      <span className="badge badge-succes">Vous</span>
                    )}
                  </td>
                  <td>{ROLES[compte.role] ?? compte.role}</td>
                  <td className="actions">
                    <button className="btn-lien" type="button" onClick={() => ouvrirFormulaire(compte)}>
                      Modifier
                    </button>
                    {compte.Id_Utilisateur !== utilisateur.Id_Utilisateur && (
                      <button className="btn-lien danger" type="button" onClick={() => supprimer(compte)}>
                        Supprimer
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {formulaireOuvert && (
        <Modal
          titre={compteModifie ? 'Modifier le compte' : 'Nouveau compte'}
          onFermer={() => setFormulaireOuvert(false)}
        >
          <UtilisateurForm
            compte={compteModifie}
            estMonCompte={compteModifie?.Id_Utilisateur === utilisateur.Id_Utilisateur}
            onEnregistrer={enregistrer}
            onAnnuler={() => setFormulaireOuvert(false)}
          />
        </Modal>
      )}
    </section>
  )
}

export default Utilisateurs
