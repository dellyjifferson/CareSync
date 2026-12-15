import logo from '../assets/caresync.png'
import { ROLES } from '../roles.js'

function Sidebar({ pages, pageActive, onChangerPage, utilisateur, onDeconnexion }) {
  return (
    <aside className="sidebar">
      <img className="logo" src={logo} alt="CareSync" />

      <nav className="menu">
        {pages.map((page) => (
          <button
            key={page.id}
            type="button"
            className={page.id === pageActive ? 'actif' : ''}
            onClick={() => onChangerPage(page.id)}
          >
            {page.titre}
          </button>
        ))}
      </nav>

      <div className="profil">
        <strong>{utilisateur.nomUtilisateur}</strong>
        <span>{ROLES[utilisateur.role]}</span>
        <button className="btn btn-secondaire" type="button" onClick={onDeconnexion}>
          Se déconnecter
        </button>
      </div>
    </aside>
  )
}

export default Sidebar
