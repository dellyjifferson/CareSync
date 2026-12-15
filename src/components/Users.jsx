import { useMemo, useState } from 'react'
import { usePopup } from '../context/popupContext.js'
import { ROLES, getInitials } from '../data/usersData.js'
import Icon from './Icon.jsx'
import Pagination from './Pagination.jsx'
import StatusBadge from './StatusBadge.jsx'
import UserModal from './UserModal.jsx'

const PAGE_SIZE = 6

function normalizeText(value) {
  return String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase('fr')
}

function Users({
  users,
  currentUser,
  isLoading,
  error,
  onReload,
  onAddUser,
  onUpdateUser,
  onDeleteUser,
  formattedDate,
}) {
  const { notify, confirm } = usePopup()
  const [search, setSearch] = useState('')
  const [roleFilter, setRoleFilter] = useState('Tous')
  const [currentPage, setCurrentPage] = useState(1)
  const [isFormOpen, setIsFormOpen] = useState(false)
  const [editingUser, setEditingUser] = useState(null)

  const normalizedSearch = normalizeText(search).trim()
  const filteredUsers = useMemo(() => {
    return users.filter((user) => {
      if (roleFilter !== 'Tous' && user.role !== roleFilter) return false
      if (!normalizedSearch) return true
      return normalizeText(`${user.nom} ${user.id}`).includes(normalizedSearch)
    })
  }, [users, roleFilter, normalizedSearch])

  const roleCounts = useMemo(() => {
    return ROLES.reduce((acc, role) => {
      acc[role] = users.filter((item) => item.role === role).length
      return acc
    }, {})
  }, [users])

  const totalPages = Math.max(1, Math.ceil(filteredUsers.length / PAGE_SIZE))
  const safePage = Math.min(currentPage, totalPages)
  const paginatedUsers = filteredUsers.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE,
  )

  const openForm = (user = null) => {
    setEditingUser(user)
    setIsFormOpen(true)
  }

  const closeForm = () => {
    setEditingUser(null)
    setIsFormOpen(false)
  }

  const handleSave = async (payload) => {
    try {
      if (editingUser) {
        await onUpdateUser(editingUser.id, payload)
        notify({
          tone: 'success',
          title: 'Compte mis à jour',
          message: `Le compte ${payload.nom} (${payload.role}) a été enregistré.`,
        })
      } else {
        const created = await onAddUser(payload)
        notify({
          tone: 'success',
          title: 'Compte créé',
          message: `Le compte ${created.nom} (${created.role}) a été ajouté.`,
        })
      }
      closeForm()
      setCurrentPage(1)
    } catch (saveError) {
      notify({
        tone: 'error',
        title: 'Enregistrement impossible',
        message: saveError.message,
      })
    }
  }

  const handleRequestDelete = async (user) => {
    const confirmed = await confirm({
      eyebrow: 'Confirmation de suppression',
      title: 'Supprimer ce compte ?',
      message:
        'Cette personne ne pourra plus se connecter à CareSync. Cette action est irréversible.',
      details: `${user.nom} · ${user.role} · ID ${user.id}`,
      confirmLabel: 'Supprimer le compte',
      cancelLabel: 'Annuler',
      tone: 'danger',
      icon: 'supprimer',
    })
    if (!confirmed) return

    try {
      await onDeleteUser(user.id)
      notify({
        tone: 'success',
        icon: 'supprimer',
        title: 'Compte supprimé',
        message: `Le compte de ${user.nom} a été supprimé.`,
      })
    } catch (deleteError) {
      notify({
        tone: 'error',
        title: 'Suppression impossible',
        message: deleteError.message,
      })
    }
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
          <h1>Utilisateurs & habilitations</h1>
          <p className="page-subtitle">
            Administration des comptes, des accès applicatifs et des rôles hospitaliers.
          </p>
        </div>
        <button
          className="btn btn-primary"
          type="button"
          onClick={() => openForm()}
          disabled={isLoading || Boolean(error)}
        >
          <Icon name="plus" size={16} />
          Nouveau compte
        </button>
      </div>

      {error && (
        <div className="module-error-banner" role="alert">
          <div className="module-error-banner-text">
            <Icon name="alerte" size={16} />
            <span>Impossible de charger les comptes depuis la base : {error}</span>
          </div>
          <button
            className="btn btn-secondary btn-sm"
            type="button"
            disabled={isLoading}
            onClick={onReload}
          >
            Réessayer
          </button>
        </div>
      )}

      <div className="summary-bar" aria-label="Répartition des comptes">
        <div className="summary-metric">
          <strong>{users.length}</strong>
          <span>comptes actifs</span>
        </div>
        <div className="summary-metric">
          <strong>{roleCounts.Administrateur || 0}</strong>
          <span>administrateur{(roleCounts.Administrateur || 0) > 1 ? 's' : ''}</span>
        </div>
        <div className="summary-metric">
          <strong>{roleCounts.Médecin || 0}</strong>
          <span>médecin{(roleCounts.Médecin || 0) > 1 ? 's' : ''}</span>
        </div>
        <div className="summary-metric">
          <strong>{roleCounts.Secrétaire || 0}</strong>
          <span>secrétaire{(roleCounts.Secrétaire || 0) > 1 ? 's' : ''}</span>
        </div>
      </div>

      <section className="panel panel-flush" aria-labelledby="users-list-title">
        <div className="panel-header">
          <div>
            <div className="eyebrow">Annuaire des accès</div>
            <h2 id="users-list-title">Liste des utilisateurs</h2>
          </div>

          <div className="filters-toolbar">
            <label className="filter-search-wrap">
              <Icon name="recherche" size={16} />
              <input
                type="text"
                value={search}
                onChange={(event) => {
                  setSearch(event.target.value)
                  setCurrentPage(1)
                }}
                placeholder="Nom d’utilisateur ou identifiant..."
                aria-label="Rechercher un utilisateur"
              />
              {search && (
                <button
                  className="input-clear-btn"
                  type="button"
                  aria-label="Effacer la recherche"
                  onClick={() => {
                    setSearch('')
                    setCurrentPage(1)
                  }}
                >
                  <Icon name="fermer" size={13} />
                </button>
              )}
            </label>

            <label className="filter-select-wrap">
              <Icon name="filtre" size={16} />
              <select
                aria-label="Filtrer par rôle"
                value={roleFilter}
                onChange={(event) => {
                  setRoleFilter(event.target.value)
                  setCurrentPage(1)
                }}
              >
                <option value="Tous">Tous les rôles</option>
                {ROLES.map((role) => (
                  <option key={role} value={role}>
                    {role}
                  </option>
                ))}
              </select>
            </label>

            <button
              className="text-button"
              type="button"
              disabled={!hasFilters}
              onClick={() => {
                setSearch('')
                setRoleFilter('Tous')
                setCurrentPage(1)
              }}
            >
              Réinitialiser
            </button>
          </div>
        </div>

        <div className="table-scroll">
          <table className="sih-table">
            <thead>
              <tr>
                <th scope="col">Nom d’utilisateur</th>
                <th scope="col">ID en base</th>
                <th scope="col">Rôle</th>
                <th scope="col" className="actions-col">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody>
              {paginatedUsers.map((user) => {
                const isCurrentUser = user.id === currentUser.id
                return (
                  <tr key={user.id}>
                    <td>
                      <div className="patient-cell">
                        <span className="patient-avatar">{getInitials(user.nom)}</span>
                        <span className="patient-info">
                          <strong>
                            {user.nom}
                            {isCurrentUser && ' (vous)'}
                          </strong>
                        </span>
                      </div>
                    </td>
                    <td className="appointment-date">{user.id}</td>
                    <td>
                      <StatusBadge label={user.role} />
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
                          <Icon name="editer" size={16} />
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
                          <Icon name="supprimer" size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>

          {isLoading ? (
            <div className="module-loading-state" role="status" aria-live="polite">
              <div className="loading-row-skeleton" />
              <div className="loading-row-skeleton" />
            </div>
          ) : !error && filteredUsers.length === 0 && (
            <div className="empty-state-box">
              <p>
                {hasFilters
                  ? 'Aucun compte ne correspond aux critères saisis.'
                  : 'Aucun compte utilisateur enregistré.'}
              </p>
            </div>
          )}
        </div>

        <div className="table-footer">
          <span>
            {filteredUsers.length} compte{filteredUsers.length > 1 ? 's' : ''}
            {hasFilters ? ` sur ${users.length}` : ''}
          </span>
          <Pagination
            currentPage={safePage}
            totalPages={totalPages}
            onPageChange={setCurrentPage}
          />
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
