import logo from '../assets/caresync.png'
import { formatPrescriptionDate } from '../data/prescriptionsData.js'

function PrescriptionPrintSheet({ prescription, consultation }) {
  if (!prescription) return null

  return (
    <section className="print-sheet" aria-label="Aperçu d’impression de la prescription">
      <header className="print-sheet-header">
        <div className="print-sheet-brand">
          <div className="print-logo-box">
            <img src={logo} alt="CareSync" />
          </div>
          <div>
            <strong>CareSync · Gestion médicale</strong>
            <p>Ordonnance médicale officielle</p>
          </div>
        </div>
        <div className="print-sheet-meta">
          <span className="print-sheet-id">{prescription.id}</span>
          <span>Date : {formatPrescriptionDate(prescription.datePrescription)}</span>
        </div>
      </header>

      <div className="print-sheet-parties">
        <div className="print-info-box">
          <span className="print-info-label">Patient</span>
          <strong>{consultation?.patientName || 'Patient non renseigné'}</strong>
          <small>Identifiant : {consultation?.patientId || '—'}</small>
        </div>
        <div className="print-info-box">
          <span className="print-info-label">Médecin prescripteur & consultation</span>
          <strong>{consultation?.doctor || 'Médecin non renseigné'}</strong>
          <small>
            Consultation {prescription.consultationId}
            {consultation?.reason ? ` · ${consultation.reason}` : ''}
          </small>
        </div>
      </div>

      <div className="print-rx-card">
        <div className="print-rx-badge">Rx · Prescription</div>
        <h2>{prescription.medicament}</h2>

        <div className="print-rx-grid">
          <div>
            <span className="print-info-label">Posologie</span>
            <p>{prescription.posologie}</p>
          </div>
          <div>
            <span className="print-info-label">Durée du traitement</span>
            <p>{prescription.duree}</p>
          </div>
          <div>
            <span className="print-info-label">Statut</span>
            <p>{prescription.statut}</p>
          </div>
        </div>

        {prescription.instructions && (
          <div className="print-rx-instructions">
            <span className="print-info-label">Instructions et recommandations</span>
            <p>{prescription.instructions}</p>
          </div>
        )}
      </div>

      <footer className="print-sheet-footer">
        <div className="print-signature">
          <span>Signature et cachet du médecin</span>
          <strong>{consultation?.doctor || 'Médecin prescripteur'}</strong>
        </div>
        <div className="print-legal">
          Document généré depuis CareSync · Référence {prescription.id}
        </div>
      </footer>
    </section>
  )
}

export default PrescriptionPrintSheet

