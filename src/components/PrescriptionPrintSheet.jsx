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
            <p>Prescription médicale</p>
          </div>
        </div>
        <div className="print-sheet-meta">
          <span className="print-sheet-id">Consultation #{prescription.consultationId}</span>
          <span>Date : {formatPrescriptionDate(consultation?.dateIso)}</span>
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
            Consultation #{prescription.consultationId}
          </small>
        </div>
      </div>

      <div className="print-rx-card">
        <div className="print-rx-badge">Rx · Prescription</div>
        <p>{prescription.texte}</p>
      </div>

      <footer className="print-sheet-footer">
        <div className="print-signature">
          <span>Signature et cachet du médecin</span>
          <strong>{consultation?.doctor || 'Médecin prescripteur'}</strong>
        </div>
        <div className="print-legal">
          Document généré depuis CareSync · Consultation #{prescription.consultationId}
        </div>
      </footer>
    </section>
  )
}

export default PrescriptionPrintSheet

