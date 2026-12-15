import { useState } from 'react'
import Accueil from './components/Accueil.jsx'
import Consultations from './components/Consultations.jsx'
import Login from './components/Login.jsx'
import Patients from './components/Patients.jsx'
import Prescriptions from './components/Prescriptions.jsx'
import Sidebar from './components/Sidebar.jsx'
import Utilisateurs from './components/Utilisateurs.jsx'
import { peut } from './roles.js'
import './App.css'

const PAGES = [
  { id: 'accueil', titre: 'Accueil' },
  { id: 'patients', titre: 'Patients' },
  { id: 'consultations', titre: 'Consultations & RDV' },
  { id: 'prescriptions', titre: 'Prescriptions' },
  { id: 'utilisateurs', titre: 'Utilisateurs', droit: 'gererUtilisateurs' },
]

function App() {
  // Utilisateur connecté (null = personne). L'API ne fournit pas de jeton :
  // recharger la page demande de se reconnecter.
  const [utilisateur, setUtilisateur] = useState(null)
  const [pageActive, setPageActive] = useState('accueil')

  function connecter(utilisateurConnecte) {
    setUtilisateur(utilisateurConnecte)
    setPageActive('accueil')
  }

  function deconnecter() {
    if (window.confirm('Voulez-vous vraiment vous déconnecter ?')) {
      setUtilisateur(null)
    }
  }

  if (!utilisateur) {
    return <Login onConnexion={connecter} />
  }

  // Chaque rôle ne voit que les pages auxquelles il a droit.
  const pagesVisibles = PAGES.filter((page) => !page.droit || peut(utilisateur, page.droit))

  return (
    <div className="application">
      <Sidebar
        pages={pagesVisibles}
        pageActive={pageActive}
        onChangerPage={setPageActive}
        utilisateur={utilisateur}
        onDeconnexion={deconnecter}
      />

      <main className="contenu">
        {pageActive === 'accueil' && <Accueil utilisateur={utilisateur} />}
        {pageActive === 'patients' && <Patients utilisateur={utilisateur} />}
        {pageActive === 'consultations' && <Consultations utilisateur={utilisateur} />}
        {pageActive === 'prescriptions' && <Prescriptions utilisateur={utilisateur} />}
        {pageActive === 'utilisateurs' && peut(utilisateur, 'gererUtilisateurs') && (
          <Utilisateurs utilisateur={utilisateur} onModifierCompte={setUtilisateur} />
        )}
      </main>
    </div>
  )
}

export default App
