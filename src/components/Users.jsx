import { useState } from 'react'
import { usePopup } from '../context/popupContext.js'
import { ROLES, getInitials } from '../data/usersData.js'
import Icon from './Icon.jsx'
import UserModal from './UserModal.jsx'

const ROLE_STYLES = {
  Administrateur: { badge: 'status-a-venir', avatar: 'avatar-blue' },
  Médecin: { badge: 'status-terminee', avatar: 'avatar-mint' },
  Secrétaire: { badge: 'status-en-cours', avatar: 'avatar-peach' },
}

function normalizeText(value) {
  return String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase('fr')
}

function Users({ users, currentUser, onAddUser, onUpdateUser, onDeleteUser, formattedDate }) {
  const { notify, confirm } = usePopup()
  const [search, setSearch] = useState('')
  const [roleFilter, setRoleFilter] = useState('Tous')
  const [isFormOpen, setIsFormOpen] = useState(false)
  const [editingUser, setEditingUser] = useState(null)

  const normalizedSearch = normalizeText(search).trim()
  const filteredUsers = users.filter((user) => {
    if (roleFilter !== 'Tous' && user.role !== roleFilter) return false
    if (!normalizedSearch) return true
    return normalizeText(`${user.nom} ${user.email} ${user.id}`).includes(normalizedSearch)
  })

  const openForm = (user = null) => {
    setEditingUser(user)
    setIsFormOpen(true)
  }

  const closeForm = () => {
    setEditingUser(null)
    setIsFormOpen(false)
  }

  const handleSave = (payload) => {
    if (editingUser) {
      onUpdateUser(editingUser.id, payload)
      notify({
        tone: 'success',
        title: 'Compte mis à jour',
        message: `Le compte de ${payload.nom} (${payload.role}) a été enregistré.`,
      })
    } else {
      const created = onAddUser(payload)
      notify({
        tone: 'success',
        title: 'Compte créé',
        message: `Le compte de ${created.nom} (${created.role}) a été ajouté.`,
      })
    }
    closeForm()
  }

  const handleRequestDelete = async (user) => {
    const confirmed = await confirm({
      eyebrow: 'CONFIRMATION DE SUPPRESSION',
      title: 'Supprimer ce compte ?',
      message:
        'Cette personne ne pourra plus se connecter à CareSync. Cette action est irréversible.',
      details: `${user.nom} · ${user.role} (${user.email})`,
      confirmLabel: 'Supprimer le compte',
      cancelLabel: 'Annuler',
      tone: 'danger',
      icon: 'supprimer',
    })
    if (!confirmed) return

    onDeleteUser(user.id)
    notify({
      tone: 'warning',
      icon: 'supprimer',
      title: 'Compte supprimé',
      message: `Le compte de ${user.nom} a été supprimé.`,
    })
  }

  const hasFilters = Boolean(normalizedSearch) || roleFilter !== 'Tous'

  return (
    <>
      <div className="page-heading">
        <div>
          <div className="date-line">
            <span className="date-indicator" />
            {formattedDate}
          </div>
          <h1>
            Utilisateurs <span className="heading-period">.</span>
          </h1>
          <p className="page-subtitle">
            Créez, modifiez et supprimez les comptes, et attribuez un rôle à chaque membre.
          </p>
        </div>
        <button className="btn btn-primary" type="button" onClick={() => openForm()}>
          <Icon name="plus" size={16} />
          Nouveau compte
        </button>
      </div>

      <section className="panel" aria-labelledby="users-list-title">
        <div className="panel-header prescriptions-panel-header">
          <div>
            <div className="eyebrow">GESTION DES COMPTES</div>
            <h2 id="users-list-title">Liste des utilisateurs</h2>
          </div>

          <div className="prescriptions-filters">
            <label className="filter-search-wrap">
              <Icon name="recherche" size={15} />
              <input
                type="text"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Nom, courriel ou identifiant..."
                aria-label="Rechercher un utilisateur"
              />
              {search && (
                <button
                  className="input-clear-btn"
                  type="button"
                  aria-label="Effacer la recherche"
                  onClick={() => setSearch('')}
                >
                  <Icon name="fermer" size={12} />
                </button>
              )}
            </label>

            <label className="filter-select-wrap">
              <Icon name="filtre" size={15} />
              <select
                aria-label="Filtrer par rôle"
                value={roleFilter}
                onChange={(event) => setRoleFilter(event.target.value)}
              >
                <option value="Tous">Tous les rôles</option>
                {ROLES.map((role) => (
                  <option key={role} value={role}>
                    {role}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </div>

        <div className="table-scroll">
          <table className="consultations-table">
            <thead>
              <tr>
                <th scope="col">Utilisateur</th>
                <th scope="col">Identifiant</th>
                <th scope="col">Rôle</th>
                <th scope="col" className="actions-col">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody>
              {filteredUsers.map((user) => {
                const isCurrentUser = user.id === currentUser.id
                const style = ROLE_STYLES[user.role] || ROLE_STYLES.Administrateur
                return (
                  <tr key={user.id}>
                    <td>
                      <div className="patient-cell">
                        <span className={`patient-avatar ${style.avatar}`}>
                          {getInitials(user.nom)}
                        </span>
                        <span className="patient-info">
                          <strong>
                            {user.nom}
                            {isCurrentUser && ' (vous)'}
                          </strong>
                          <small>{user.email}</small>
                        </span>
                      </div>
                    </td>
                    <td className="appointment-date">{user.id}</td>
                    <td>
                      <span className={`status ${style.badge}`}>
                        <span />
                        {user.role}
                      </span>
                    </td>
                    <td className="actions-col">
                      <div className="row-actions">
                        <button
                          className="row-action-btn"
                          type="button"
                          title="Modifier le compte"
                          aria-label={`Modifier le compte de ${user.nom}`}
                          onClick={() => openForm(user)}
                        >
                          <Icon name="editer" size={15} />
                        </button>
                        <button
                          className="row-action-btn is-danger"
                          type="button"
                          title={
                            isCurrentUser
                              ? 'Vous ne pouvez pas supprimer votre propre compte'
                              : 'Supprimer le compte'
                          }
                          aria-label={`Supprimer le compte de ${user.nom}`}
                          disabled={isCurrentUser}
                          onClick={() => handleRequestDelete(user)}
                        >
                          <Icon name="supprimer" size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>

          {filteredUsers.length === 0 && (
            <div className="empty-search">Aucun compte ne correspond aux critères saisis.</div>
          )}
        </div>

        <div className="table-footer">
          <span>
            {filteredUsers.length} compte{filteredUsers.length > 1 ? 's' : ''}
            {hasFilters ? ` sur ${users.length}` : ''}
          </span>
        </div>
      </section>

      {isFormOpen && (
        <UserModal
          user={editingUser}
          users={users}
          isCurrentUser={editingUser?.id === currentUser.id}
          onSave={handleSave}
          onClose={closeForm}
        />
      )}
    </>
  )
}

export default Users
