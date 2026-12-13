import { useEffect, useState } from 'react'
import { usePopup } from '../context/popupContext.js'
import {
  CONSULTATIONS_DATA,
  generatePrescriptionId,
  loadPrescriptions,
  savePrescriptions,
} from '../data/prescriptionsData.js'
import { canAccess } from '../data/usersData.js'
import Icon from './Icon.jsx'
import MetricCard from './MetricCard.jsx'
import Prescriptions from './Prescriptions.jsx'
import RecentConsultations from './RecentConsultations.jsx'
import Sidebar from './Sidebar.jsx'
import Topbar from './Topbar.jsx'
import Users from './Users.jsx'

function Dashboard({ currentUser, onLogout, users, onAddUser, onUpdateUser, onDeleteUser }) {
  const { isConfirmOpen } = usePopup()
  const [activePage, setActivePage] = useState('overview')
  const [searchTerm, setSearchTerm] = useState('')
  const [isSidebarOpen, setIsSidebarOpen] = useState(false)
  const [prescriptions, setPrescriptions] = useState(() => loadPrescriptions())

  useEffect(() => {
    savePrescriptions(prescriptions)
  }, [prescriptions])

  useEffect(() => {
    if (!isSidebarOpen) return undefined
    const handleKeyDown = (event) => {
      if (event.key === 'Escape' && !isConfirmOpen) {
        setIsSidebarOpen(false)
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isSidebarOpen, isConfirmOpen])

  const effectivePage = canAccess(currentUser, activePage) ? activePage : 'overview'

  const date = new Intl.DateTimeFormat('fr-FR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(new Date())
  const formattedDate = date.charAt(0).toLocaleUpperCase('fr') + date.slice(1)

  const handleSelectPage = (pageKey) => {
    if (!canAccess(currentUser, pageKey)) return
    setActivePage(pageKey)
    setSearchTerm('')
  }

  const handleAddPrescription = (payload) => {
    const newPrescription = {
      id: generatePrescriptionId(prescriptions),
      ...payload,
    }
    setPrescriptions((prev) => [newPrescription, ...prev])
    return newPrescription
  }

  const handleUpdatePrescription = (id, payload) => {
    setPrescriptions((prev) =>
      prev.map((item) => (item.id === id ? { ...item, ...payload } : item)),
    )
  }

  const handleDeletePrescription = (id) => {
    setPrescriptions((prev) => prev.filter((item) => item.id !== id))
  }

  const metrics = [
    {
      label: 'Patients enregistrés',
      value: '248',
      note: 'depuis le mois dernier',
      icon: 'patientsTotal',
      tone: 'blue',
      trend: '+12 %',
    },
    {
      label: 'Consultations',
      value: '36',
      note: 'depuis le mois dernier',
      icon: 'consultations',
      tone: 'mint',
      trend: '+8 %',
    },
    {
      label: 'Prescriptions',
      value: String(prescriptions.length),
      note: 'ordonnances suivies',
      icon: 'prescriptions',
      tone: 'peach',
      trend: canAccess(currentUser, 'prescriptions') ? 'Gérer' : 'Accès restreint',
      onClick: canAccess(currentUser, 'prescriptions')
        ? () => handleSelectPage('prescriptions')
        : undefined,
    },
    {
      label: 'Équipe médicale',
      value: '12',
      note: 'membres actifs',
      icon: 'equipe',
      tone: 'lavender',
      trend: 'Stable',
    },
  ]

  return (
    <div className="app-shell">
      <Sidebar
        currentUser={currentUser}
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
        activePage={effectivePage}
        onSelectPage={handleSelectPage}
      />
      <div className="main-column">
        <Topbar
          currentUser={currentUser}
          onLogout={onLogout}
          onMenuClick={() => setIsSidebarOpen((open) => !open)}
          searchTerm={searchTerm}
          onSearchChange={setSearchTerm}
          showSearch={effectivePage === 'overview'}
        />
        <main className="dashboard-content">
          {effectivePage === 'utilisateurs' && (
            <Users
              users={users}
              currentUser={currentUser}
              onAddUser={onAddUser}
              onUpdateUser={onUpdateUser}
              onDeleteUser={onDeleteUser}
              formattedDate={formattedDate}
            />
          )}

          {effectivePage === 'prescriptions' && (
            <Prescriptions
              prescriptions={prescriptions}
              consultations={CONSULTATIONS_DATA}
              onAddPrescription={handleAddPrescription}
              onUpdatePrescription={handleUpdatePrescription}
              onDeletePrescription={handleDeletePrescription}
              formattedDate={formattedDate}
            />
          )}

          {effectivePage === 'overview' && (
            <>
              <div className="page-heading">
                <div>
                  <div className="date-line">
                    <span className="date-indicator" />
                    {formattedDate}
                  </div>
                  <h1>
                    Bonjour, {currentUser.nom.trim().split(/\s+/)[0]}{' '}
                    <span className="heading-period">.</span>
                  </h1>
                  <p className="page-subtitle">
                    Voici un aperçu de l’activité de votre établissement.
                  </p>
                </div>
                <div className="demo-badge">
                  <span />
                  Connecté · {currentUser.role}
                </div>
              </div>

              <section aria-labelledby="overview-title" className="overview-section">
                <div className="section-heading">
                  <div>
                    <h2 id="overview-title">Vue d’ensemble</h2>
                    <p>Les indicateurs clés de votre établissement</p>
                  </div>
                  <button className="date-filter" type="button" disabled>
                    <span className="calendar-mark">
                      <Icon name="consultations" size={16} />
                    </span>
                    Ce mois-ci
                    <Icon name="fleche" size={15} className="filter-chevron" />
                  </button>
                </div>
                <div className="metrics-grid">
                  {metrics.map((metric) => (
                    <MetricCard key={metric.label} {...metric} />
                  ))}
                </div>
              </section>

              <div className="lower-grid">
                <RecentConsultations searchTerm={searchTerm} />
                <section className="panel schedule-panel" aria-labelledby="schedule-title">
                  <div className="panel-header schedule-header">
                    <div>
                      <div className="eyebrow">AUJOURD’HUI</div>
                      <h2 id="schedule-title">Rendez-vous</h2>
                    </div>
                    <span className="schedule-icon">
                      <Icon name="consultations" size={19} />
                    </span>
                  </div>
                  <div className="schedule-count">
                    08<span> / 12</span>
                  </div>
                  <p className="schedule-caption">rendez-vous programmés</p>
                  <div className="schedule-progress" aria-label="8 rendez-vous sur 12">
                    <span />
                  </div>
                  <div className="schedule-meta">
                    <span>
                      <i className="legend-dot done" /> Terminés <strong>5</strong>
                    </span>
                    <span>
                      <i className="legend-dot upcoming" /> À venir <strong>3</strong>
                    </span>
                  </div>
                  <div className="schedule-note">
                    <Icon name="tendance" size={15} />
                    <span>Activité régulière aujourd’hui</span>
                  </div>
                </section>
              </div>
            </>
          )}

          <footer className="dashboard-footer">
            <span>CareSync · Espace de gestion médicale</span>
            <span>Données enregistrées localement · API non connectée</span>
          </footer>
        </main>
      </div>
    </div>
  )
}

export default Dashboard
