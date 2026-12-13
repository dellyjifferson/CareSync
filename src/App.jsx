import { useEffect, useState } from 'react'
import Dashboard from './components/Dashboard.jsx'
import Login from './components/Login.jsx'
import { usePopup } from './context/popupContext.js'
import {
  generateUserId,
  loadSessionUserId,
  loadUsers,
  saveSessionUserId,
  saveUsers,
} from './data/usersData.js'
import './App.css'

function App() {
  const { notify, confirm, clearHistory } = usePopup()
  const [users, setUsers] = useState(loadUsers)
  const [currentUserId, setCurrentUserId] = useState(loadSessionUserId)

  useEffect(() => {
    saveUsers(users)
  }, [users])

  useEffect(() => {
    saveSessionUserId(currentUserId)
  }, [currentUserId])

  const currentUser = users.find((user) => user.id === currentUserId)

  const handleLogin = (user) => {
    setCurrentUserId(user.id)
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
      details: `${currentUser.nom} · ${currentUser.role} (${currentUser.email})`,
      confirmLabel: 'Se déconnecter',
      cancelLabel: 'Annuler',
      tone: 'danger',
      icon: 'deconnexion',
    })
    if (!confirmed) return

    const userName = currentUser.nom
    clearHistory()
    setCurrentUserId(null)
    notify({
      tone: 'info',
      icon: 'deconnexion',
      title: 'Déconnexion effectuée',
      message: `La session de ${userName} a bien été fermée.`,
      record: false,
    })
  }

  const handleAddUser = (payload) => {
    const newUser = { id: generateUserId(users), ...payload }
    setUsers((prev) => [...prev, newUser])
    return newUser
  }

  const handleUpdateUser = (id, payload) => {
    setUsers((prev) =>
      prev.map((user) =>
        user.id === id
          ? { ...user, ...payload, ...(id === currentUserId ? { role: user.role } : {}) }
          : user,
      ),
    )
  }

  const handleDeleteUser = (id) => {
    if (id === currentUserId) return
    setUsers((prev) => prev.filter((user) => user.id !== id))
  }

  if (!currentUser) {
    return <Login users={users} onLogin={handleLogin} />
  }

  return (
    <Dashboard
      currentUser={currentUser}
      onLogout={handleLogout}
      users={users}
      onAddUser={handleAddUser}
      onUpdateUser={handleUpdateUser}
      onDeleteUser={handleDeleteUser}
    />
  )
}

export default App
