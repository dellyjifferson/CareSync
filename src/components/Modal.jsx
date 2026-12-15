// Fenêtre affichée par-dessus la page (utilisée pour les formulaires et les fiches).
// Elle se ferme seulement avec × (ou Annuler) : un clic à côté ne fait pas perdre la saisie.
function Modal({ titre, onFermer, children }) {
  return (
    <div className="modal-fond">
      <div className="modal" role="dialog" aria-label={titre}>
        <div className="modal-entete">
          <h2>{titre}</h2>
          <button className="btn-fermer" type="button" aria-label="Fermer" onClick={onFermer}>
            ×
          </button>
        </div>
        {children}
      </div>
    </div>
  )
}

export default Modal
