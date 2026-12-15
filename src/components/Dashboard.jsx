import { useEffect, useState } from 'react'
import { usePopup } from '../context/popupContext.js'
import { loadAppointmentsState } from '../data/consultationsData.js'
import { canAccess } from '../data/usersData.js'
import { getConsultations, mapConsultationRecord } from '../api/consultationApi.js'
import Consultations from './Consultations.jsx'
import { getDashboardStats } from '../api/dashboardStatsApi.js'
import Icon from './Icon.jsx'
import MetricCard from './MetricCard.jsx'
import Patients from './Patients.jsx'
import Prescriptions from './Prescriptions.jsx'
import RecentConsultations from './RecentConsultations.jsx'
import Sidebar from './Sidebar.jsx'
import Topbar from './Topbar.jsx'
import Users from './Users.jsx'

const PAGE_TITLES = {
  overview: 'Vue d’ensemble',
  patients: 'Patients',
  consultations: 'Consultations & Rendez-vous',
  prescriptions: 'Prescriptions',
  utilisateurs: 'Utilisateurs',
}

function Dashboard({
  currentUser,
  onLogout,
  users,
  usersLoading,
  usersError,
  onReloadUsers,
  onAddUser,
  onUpdateUser,
  onDeleteUser,
}) {
  const { isConfirmOpen } = usePopup()
  const [activePage, setActivePage] = useState('overview')
  const [searchTerm, setSearchTerm] = useState('')
  const [isSidebarOpen, setIsSidebarOpen] = useState(false)
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false)
  const [recentConsultations, setRecentConsultations] = useState([])
  const [recentConsultationsError, setRecentConsultationsError] = useState('')
  const [isLoadingRecentConsultations, setIsLoadingRecentConsultations] = useState(true)
  const [recentConsultationsReload, setRecentConsultationsReload] = useState(0)
  const [dashboardStats, setDashboardStats] = useState({})
  const [dashboardStatsErrors, setDashboardStatsErrors] = useState([])
  const [isLoadingDashboardStats, setIsLoadingDashboardStats] = useState(true)
  const [dashboardStatsReload, setDashboardStatsReload] = useState(0)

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

  useEffect(() => {
    if (effectivePage !== 'overview') return undefined

    const controller = new AbortController()
    getDashboardStats(controller.signal)
      .then(({ counts, errors }) => {
        if (controller.signal.aborted) return
        setDashboardStats(counts)
        setDashboardStatsErrors(errors)
      })
      .catch((error) => {
        if (!controller.signal.aborted) {
          setDashboardStats({})
          setDashboardStatsErrors([error.message])
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setIsLoadingDashboardStats(false)
      })

    return () => controller.abort()
  }, [effectivePage, dashboardStatsReload])

  useEffect(() => {
    if (effectivePage !== 'overview') return undefined

    const controller = new AbortController()
    getConsultations(controller.signal)
      .then((records) => {
        if (controller.signal.aborted) return
        setRecentConsultations(records.map((record) => mapConsultationRecord(record)))
        setRecentConsultationsError('')
      })
      .catch((error) => {
        if (!controller.signal.aborted) {
          setRecentConsultations([])
          setRecentConsultationsError(error.message)
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setIsLoadingRecentConsultations(false)
      })

    return () => controller.abort()
  }, [effectivePage, recentConsultationsReload])

  const date = new Intl.DateTimeFormat('fr-FR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(new Date())
  const formattedDate = date.charAt(0).toLocaleUpperCase('fr') + date.slice(1)

  const handleSelectPage = (pageKey) => {
    if (!canAccess(currentUser, pageKey)) return
    if (pageKey === 'overview') {
      setDashboardStats({})
      setDashboardStatsErrors([])
      setIsLoadingDashboardStats(true)
      setDashboardStatsReload((count) => count + 1)
      setRecentConsultations([])
      setRecentConsultationsError('')
      setIsLoadingRecentConsultations(true)
      setRecentConsultationsReload((count) => count + 1)
    }
    setActivePage(pageKey)
    setSearchTerm('')
  }

  const appointmentsList = loadAppointmentsState().appointments
  const completedRdv = appointmentsList.filter((item) => item.statut === 'Terminé').length
  const activeRdv = appointmentsList.filter((item) => item.statut !== 'Annulé').length
  const confirmedRdv = appointmentsList.filter((item) => item.statut === 'Confirmé').length
  const pendingRdv = appointmentsList.filter((item) => item.statut === 'En attente').length
  const progressPercent = activeRdv > 0 ? Math.round((completedRdv / activeRdv) * 100) : 0

  const metrics = [
    {
      label: 'Patients suivis',
      value: dashboardStats.patients ?? (isLoadingDashboardStats ? '…' : '—'),
      note: 'dossiers enregistrés',
      icon: 'patientsTotal',
      tone: 'info',
    },
    {
      label: 'Consultations',
      value: dashboardStats.consultations ?? (isLoadingDashboardStats ? '…' : '—'),
      note: 'consultations enregistrées',
      icon: 'consultations',
      tone: 'success',
      trend: 'Accéder',
      onClick: canAccess(currentUser, 'consultations')
        ? () => handleSelectPage('consultations')
        : undefined,
    },
    {
      label: 'Prescriptions',
      value: dashboardStats.prescriptions ?? (isLoadingDashboardStats ? '…' : '—'),
      note: 'ordonnances enregistrées',
      icon: 'prescriptions',
      tone: 'warning',
      trend: canAccess(currentUser, 'prescriptions') ? 'Gérer' : 'Accès restreint',
      onClick: canAccess(currentUser, 'prescriptions')
        ? () => handleSelectPage('prescriptions')
        : undefined,
    },
    {
      label: 'Équipe médicale',
      value: dashboardStats.users ?? (isLoadingDashboardStats ? '…' : '—'),
      note: 'comptes enregistrés',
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
          {effectivePage === 'patients' && (
            <Patients
              currentUser={currentUser}
              formattedDate={formattedDate}
            />
          )}

          {effectivePage === 'utilisateurs' && (
            <Users
              users={users}
              isLoading={usersLoading}
              error={usersError}
              onReload={onReloadUsers}
              currentUser={currentUser}
              onAddUser={onAddUser}
              onUpdateUser={onUpdateUser}
              onDeleteUser={onDeleteUser}
              formattedDate={formattedDate}
            />
          )}

          {effectivePage === 'prescriptions' && (
            <Prescriptions currentUser={currentUser} formattedDate={formattedDate} />
          )}

          {effectivePage === 'consultations' && (
            <Consultations
              currentUser={currentUser}
              users={users}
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
                    <p>Comptages issus de la base de données</p>
                  </div>
                </div>
                {dashboardStatsErrors.length > 0 && (
                  <div className="module-error-banner" role="alert">
                    <div className="module-error-banner-text">
                      <Icon name="alerte" size={16} />
                      <span>
                        Impossible de charger certains indicateurs depuis la base de données :{' '}
                        {dashboardStatsErrors.join(' · ')}
                      </span>
                    </div>
                    <button
                      className="btn btn-secondary btn-sm"
                      type="button"
                      disabled={isLoadingDashboardStats}
                      onClick={() => {
                        setDashboardStats({})
                        setDashboardStatsErrors([])
                        setIsLoadingDashboardStats(true)
                        setDashboardStatsReload((count) => count + 1)
                      }}
                    >
                      Réessayer
                    </button>
                  </div>
                )}
                <div className="kpi-strip">
                  {metrics.map((metric) => (
                    <MetricCard key={metric.label} {...metric} />
                  ))}
                </div>
              </section>

              <div className="lower-grid">
                <RecentConsultations
                  searchTerm={searchTerm}
                  consultations={recentConsultations}
                  error={recentConsultationsError}
                  isLoading={isLoadingRecentConsultations}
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
                    <span>Rendez-vous stockés localement; aucune route API disponible</span>
                  </div>
                </section>
              </div>
            </>
          )}

          <footer className="dashboard-footer">
            <span>CareSync · Système d’information hospitalière</span>
            <span>Consultations et prescriptions synchronisées avec l’API</span>
          </footer>
        </main>
      </div>
    </div>
  )
}

export default Dashboard
