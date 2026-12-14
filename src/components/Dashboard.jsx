import { useEffect, useState } from 'react'
import { usePopup } from '../context/popupContext.js'
import { loadConsultationsState } from '../data/consultationsData.js'
import {
  CONSULTATIONS_DATA,
  generatePrescriptionId,
  loadPrescriptions,
  savePrescriptions,
} from '../data/prescriptionsData.js'
import { canAccess } from '../data/usersData.js'
import Consultations from './Consultations.jsx'
import Icon from './Icon.jsx'
import MetricCard from './MetricCard.jsx'
import Prescriptions from './Prescriptions.jsx'
import RecentConsultations from './RecentConsultations.jsx'
import Sidebar from './Sidebar.jsx'
import Topbar from './Topbar.jsx'
import Users from './Users.jsx'

const PAGE_TITLES = {
  overview: 'Vue d’ensemble',
  consultations: 'Consultations & Rendez-vous',
  prescriptions: 'Prescriptions',
  utilisateurs: 'Utilisateurs',
}

function Dashboard({ currentUser, onLogout, users, onAddUser, onUpdateUser, onDeleteUser }) {
  const { isConfirmOpen } = usePopup()
  const [activePage, setActivePage] = useState('overview')
  const [searchTerm, setSearchTerm] = useState('')
  const [isSidebarOpen, setIsSidebarOpen] = useState(false)
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false)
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

  const clinicalState = loadConsultationsState()
  const consultationsList = clinicalState.consultations
  const appointmentsList = clinicalState.appointments
  const completedRdv = appointmentsList.filter((item) => item.statut === 'Terminé').length
  const activeRdv = appointmentsList.filter((item) => item.statut !== 'Annulé').length
  const confirmedRdv = appointmentsList.filter((item) => item.statut === 'Confirmé').length
  const pendingRdv = appointmentsList.filter((item) => item.statut === 'En attente').length
  const progressPercent = activeRdv > 0 ? Math.round((completedRdv / activeRdv) * 100) : 0

  const metrics = [
    {
      label: 'Patients suivis',
      value: '248',
      note: 'dossiers actifs',
      icon: 'patientsTotal',
      tone: 'info',
      trend: '+12 %',
    },
    {
      label: 'Consultations',
      value: String(consultationsList.length),
      note: 'dossiers enregistrés',
      icon: 'consultations',
      tone: 'success',
      trend: 'Accéder',
      onClick: canAccess(currentUser, 'consultations')
        ? () => handleSelectPage('consultations')
        : undefined,
    },
    {
      label: 'Prescriptions',
      value: String(prescriptions.length),
      note: 'ordonnances suivies',
      icon: 'prescriptions',
      tone: 'warning',
      trend: canAccess(currentUser, 'prescriptions') ? 'Gérer' : 'Accès restreint',
      onClick: canAccess(currentUser, 'prescriptions')
        ? () => handleSelectPage('prescriptions')
        : undefined,
    },
    {
      label: 'Équipe médicale',
      value: String(users.length),
      note: 'comptes actifs',
      icon: 'equipe',
      tone: 'info',
      trend: canAccess(currentUser, 'utilisateurs') ? 'Administrer' : 'Actif',
      onClick: canAccess(currentUser, 'utilisateurs')
        ? () => handleSelectPage('utilisateurs')
        : undefined,
    },
  ]

  return (
    <div className={`app-shell${isSidebarCollapsed ? ' is-sidebar-collapsed' : ''}`}>
      <Sidebar
        currentUser={currentUser}
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
        isCollapsed={isSidebarCollapsed}
        onToggleCollapse={() => setIsSidebarCollapsed((prev) => !prev)}
        activePage={effectivePage}
        onSelectPage={handleSelectPage}
      />

      <div className="main-column">
        <Topbar
          currentUser={currentUser}
          onLogout={onLogout}
          onMenuClick={() => setIsSidebarOpen((open) => !open)}
          pageTitle={PAGE_TITLES[effectivePage] || 'Vue d’ensemble'}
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

          {effectivePage === 'consultations' && (
            <Consultations users={users} formattedDate={formattedDate} />
          )}

          {effectivePage === 'overview' && (
            <>
              <div className="page-heading">
                <div>
                  <div className="date-line">
                    <span className="date-indicator" />
                    {formattedDate}
                  </div>
                  <h1>Bonjour, {currentUser.nom.trim().split(/\s+/)[0]}</h1>
                  <p className="page-subtitle">
                    Synthèse opérationnelle de l’activité médicale et administrative.
                  </p>
                </div>

                <div className="role-pill-header">
                  <span className="role-pill-dot" />
                  <span>
                    {currentUser.nom} · {currentUser.role}
                  </span>
                </div>
              </div>

              <section aria-labelledby="overview-title">
                <div className="section-heading">
                  <div>
                    <h2 id="overview-title">Indicateurs de l’établissement</h2>
                    <p>Vue consolidée des services actifs</p>
                  </div>
                </div>
                <div className="kpi-strip">
                  {metrics.map((metric) => (
                    <MetricCard key={metric.label} {...metric} />
                  ))}
                </div>
              </section>

              <div className="lower-grid">
                <RecentConsultations
                  searchTerm={searchTerm}
                  consultations={consultationsList}
                  onViewAll={
                    canAccess(currentUser, 'consultations')
                      ? () => handleSelectPage('consultations')
                      : undefined
                  }
                />

                <section className="panel schedule-panel" aria-labelledby="schedule-title">
                  <div className="schedule-header">
                    <div>
                      <div className="eyebrow">Programme clinique</div>
                      <h2 id="schedule-title">Rendez-vous</h2>
                    </div>
                    <span className="schedule-icon" aria-hidden="true">
                      <Icon name="consultations" size={19} />
                    </span>
                  </div>

                  <div>
                    <div className="schedule-count-row">
                      <div className="schedule-count">
                        {String(completedRdv).padStart(2, '0')}
                        <span> / {String(activeRdv).padStart(2, '0')}</span>
                      </div>
                      <span className="schedule-caption">{progressPercent} % traités</span>
                    </div>
                    <p className="schedule-caption">rendez-vous actifs suivis</p>
                  </div>

                  <div
                    className="schedule-progress"
                    aria-label={`${completedRdv} rendez-vous terminés sur ${activeRdv}`}
                  >
                    <span style={{ width: `${progressPercent}%` }} />
                  </div>

                  <div className="schedule-meta">
                    <div className="schedule-meta-row">
                      <i className="legend-dot done" />
                      <span>Terminés</span>
                      <strong>{completedRdv}</strong>
                    </div>
                    <div className="schedule-meta-row">
                      <i className="legend-dot upcoming" />
                      <span>Confirmés</span>
                      <strong>{confirmedRdv}</strong>
                    </div>
                    <div className="schedule-meta-row">
                      <i className="legend-dot pending" />
                      <span>En attente</span>
                      <strong>{pendingRdv}</strong>
                    </div>
                  </div>

                  {canAccess(currentUser, 'consultations') && (
                    <button
                      type="button"
                      className="btn btn-secondary"
                      onClick={() => handleSelectPage('consultations')}
                    >
                      <Icon name="consultations" size={16} />
                      Gérer les rendez-vous
                    </button>
                  )}

                  <div className="schedule-note">
                    <Icon name="info" size={16} />
                    <span>Synchronisation locale active · API prête</span>
                  </div>
                </section>
              </div>
            </>
          )}

          <footer className="dashboard-footer">
            <span>CareSync · Système d’information hospitalière</span>
            <span>Données persistées localement</span>
          </footer>
        </main>
      </div>
    </div>
  )
}

export default Dashboard
