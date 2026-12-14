import Icon from './Icon.jsx'

function Pagination({ currentPage, totalPages, onPageChange }) {
  if (totalPages <= 1) return null

  const pages = Array.from({ length: totalPages }, (_, index) => index + 1)

  return (
    <nav className="pagination-controls" aria-label="Pagination du tableau">
      <button
        type="button"
        className="pagination-btn"
        onClick={() => onPageChange(currentPage - 1)}
        disabled={currentPage <= 1}
        aria-label="Page précédente"
      >
        <Icon name="chevronGauche" size={14} />
        <span>Précédent</span>
      </button>

      {pages.map((page) => (
        <button
          key={page}
          type="button"
          className={`pagination-btn${page === currentPage ? ' is-active' : ''}`}
          aria-current={page === currentPage ? 'page' : undefined}
          onClick={() => onPageChange(page)}
        >
          {page}
        </button>
      ))}

      <button
        type="button"
        className="pagination-btn"
        onClick={() => onPageChange(currentPage + 1)}
        disabled={currentPage >= totalPages}
        aria-label="Page suivante"
      >
        <span>Suivant</span>
        <Icon name="chevronDroite" size={14} />
      </button>
    </nav>
  )
}

export default Pagination
