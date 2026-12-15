function ActionButton({ action, onClick }) {
  const libelles = {
    modifier: 'Modifier',
    supprimer: 'Supprimer',
    voir: 'Voir',
    imprimer: 'Imprimer',
  }
  const Icone = {
    modifier: IconeCrayon,
    supprimer: IconeCorbeille,
    voir: IconeOeil,
    imprimer: IconeImprimante,
  }[action]
  const libelle = libelles[action]

  return (
    <button
      className={`btn-icone${action === 'supprimer' ? ' danger' : ''}`}
      type="button"
      aria-label={libelle}
      title={libelle}
      data-label={libelle}
      onClick={onClick}
    >
      <Icone />
    </button>
  )
}

function IconeCrayon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="m15 5 4 4M4 20l4.5-1 10-10a2.1 2.1 0 0 0-3-3l-10 10L4 20Z" />
    </svg>
  )
}

function IconeCorbeille() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 7h16M10 11v6m4-6v6M5 7l1 13h12l1-13M9 7V4h6v3" />
    </svg>
  )
}

function IconeOeil() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  )
}

function IconeImprimante() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M6 9V3h12v6M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
      <path d="M6 14h12v7H6zM18 12h.01" />
    </svg>
  )
}

export default ActionButton
