import { useEffect, useState } from 'react'
import Dashboard from './components/Dashboard.jsx'
import Login from './components/Login.jsx'
import WelcomePage from './components/WelcomePage.jsx'
import {
  createUser as createApiUser,
  deleteUser as deleteApiUser,
  getUsers,
  updateUser as updateApiUser,
} from './api/userApi.js'
import { usePopup } from './context/popupContext.js'
import './App.css'

function App() {
  const { notify, confirm, clearHistory } = usePopup()
  const [users, setUsers] = useState([])
  const [usersLoading, setUsersLoading] = useState(false)
  const [usersError, setUsersError] = useState('')
  const [usersReload, setUsersReload] = useState(0)
  const [currentUser, setCurrentUser] = useState(null)
  const [isLoginOpen, setIsLoginOpen] = useState(false)

  useEffect(() => {
    if (!currentUser?.id) return undefined

    const controller = new AbortController()
    getUsers(controller.signal)
      .then((records) => {
        if (!controller.signal.aborted) setUsers(records)
      })
      .catch((error) => {
        if (!controller.signal.aborted) {
          setUsers([])
          setUsersError(error.message)
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setUsersLoading(false)
      })

    return () => controller.abort()
  }, [currentUser?.id, usersReload])

  const handleLogin = (user) => {
    setIsLoginOpen(false)
    setUsersLoading(true)
    setUsersError('')
    setCurrentUser(user)
    notify({
      tone: 'success',
      icon: 'connexion',
      title: 'Connexion réussie',
      message: `Bienvenue, ${user.nom} (${user.role}).`,
    })
  }

  const handleLogout = async () => {
    if (!currentUser) return
    const confirmed = await confirm({
      eyebrow: 'SESSION UTILISATEUR',
      title: 'Se déconnecter ?',
      message:
        'Voulez-vous vraiment fermer votre session actuelle ? Vous devrez vous reconnecter pour accéder à CareSync.',
      details: `${currentUser.nom} · ${currentUser.role}`,
      confirmLabel: 'Se déconnecter',
      cancelLabel: 'Annuler',
      tone: 'danger',
      icon: 'deconnexion',
    })
    if (!confirmed) return

    const userName = currentUser.nom
    clearHistory()
    setCurrentUser(null)
    setIsLoginOpen(false)
    setUsers([])
    setUsersError('')
    setUsersLoading(false)
    notify({
      tone: 'info',
      icon: 'deconnexion',
      title: 'Déconnexion effectuée',
      message: `La session de ${userName} a bien été fermée.`,
      record: false,
    })
  }

  const handleAddUser = async (payload) => {
    const createdUser = await createApiUser(payload)
    setUsers((prev) => [...prev, createdUser])
    return createdUser
  }

  const handleUpdateUser = async (id, payload) => {
    const updatedUser = await updateApiUser(id, payload)
    setUsers((prev) =>
      prev.map((user) => (user.id === id ? updatedUser : user)),
    )
    if (updatedUser.id === currentUser.id) {
      setCurrentUser((user) => ({ ...user, nom: updatedUser.nom, role: updatedUser.role }))
    }
    return updatedUser
  }

  const handleDeleteUser = async (id) => {
    if (id === currentUser.id) return
    await deleteApiUser(id)
    setUsers((prev) => prev.filter((user) => user.id !== id))
  }

  const handleReloadUsers = () => {
    setUsersLoading(true)
    setUsersError('')
    setUsersReload((count) => count + 1)
  }

  if (!currentUser) {
    return isLoginOpen ? (
      <Login onLogin={handleLogin} onBack={() => setIsLoginOpen(false)} />
    ) : (
      <WelcomePage onLogin={() => setIsLoginOpen(true)} />
    )
  }

  return (
    <Dashboard
      currentUser={currentUser}
      onLogout={handleLogout}
      users={users}
      usersLoading={usersLoading}
      usersError={usersError}
      onReloadUsers={handleReloadUsers}
      onAddUser={handleAddUser}
      onUpdateUser={handleUpdateUser}
      onDeleteUser={handleDeleteUser}
    />
  )
}

export default App
