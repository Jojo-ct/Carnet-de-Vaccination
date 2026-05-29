import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import './ChildProfile.css';

function ChildProfile() {
  const navigate = useNavigate();
  const { idChild } = useParams();

  // --- États des données de l'enfant ---
  const [childData, setChildData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // --- États de contrôle des Modaux ---
  const [showVaccinateModal, setShowVaccinateModal] = useState(false);
  const [showScheduleModal, setShowScheduleModal] = useState(false);

  // --- États des formulaires modaux ---
  const [selectedVaccin, setSelectedVaccin] = useState(null);
  const [numLot, setNumLot] = useState('');
  const [dateRattrapage, setDateRattrapage] = useState('');
  const [modalSubmitLoading, setModalSubmitLoading] = useState(false);
  const [modalError, setModalError] = useState('');
  const [modalSuccess, setModalSuccess] = useState('');

  const handlePrintQR = () => {
    window.print();
  };

  // --- Fetch initial connecté à ta vue Django ---
  const fetchRealData = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token'); // Si tu utilises un système d'authentification (ex: JWT)
      
      const response = await fetch(`http://127.0.0.1:8000/api/enfants/${idChild}/`, {
        headers: { 
          'Authorization': token ? `Bearer ${token}` : '',
          'Content-Type': 'application/json'
        }
      });
      
      if (!response.ok) {
        throw new Error("Cet enfant n'existe pas ou le dossier est introuvable.");
      }
      
      const data = await response.json();
      setChildData(data);
      setError(null);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (idChild) {
      fetchRealData();
    }
  }, [idChild]);

  // --- Soumission 1 : Acte de vaccination (Envoi au Back) ---
  const handleVaccinateSubmit = async (e) => {
    e.preventDefault();
    setModalSubmitLoading(true);
    setModalError('');

    try {
      const token = localStorage.getItem('accessToken');
      const response = await fetch(`http://127.0.0.1:8000/api/enfants/${idChild}/vacciner/`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': token ? `Bearer ${token}` : ''
        },
        body: JSON.stringify({
          vaccin_id: selectedVaccin?.id,
          numero_lot: numLot
        })
      });

      const resData = await response.json();
      if (!response.ok) throw new Error(resData.error || "Erreur lors de l'enregistrement de l'administration.");
      if (resData.error){
        setModalError(resData.error);
        return;
      }
      setModalSuccess("Vaccin administré");
      setTimeout(() => {
     setShowVaccinateModal(false);
      setNumLot('');
      fetchRealData(); // Rafraîchissement des listes à chaud
}, 3000);
    } catch (err) {
      setModalError(err.message);
    } finally {
      setModalSubmitLoading(false);
    }
  };

  // --- Soumission 2 : Programmer un rendez-vous (Contrôle chronologique côté Back) ---
  const handleScheduleSubmit = async (e) => {
    e.preventDefault();
    setModalSubmitLoading(true);
    setModalError('');

    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`http://127.0.0.1:8000/api/enfants/${idChild}/programmer/`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': token ? `Bearer ${token}` : ''
        },
        body: JSON.stringify({
          vaccin_id: selectedVaccin?.id,
          date_rendez_vous: dateRattrapage
        })
      });

      const resData = await response.json();
      if (!response.ok) throw new Error(resData.error || "Programmation rejetée par le serveur.");
      setShowScheduleModal(false);
      setDateRattrapage('');
      fetchRealData(); // Rechargement
    } catch (err) {
      setModalError(err.message);
    } finally {
      setModalSubmitLoading(false);
    }
  };

  // --- Fonction utilitaire pour générer les initiales de l'avatar ---
  const getInitials = (fullname) => {
    if (!fullname) return "PEV";
    const parts = fullname.trim().split(' ');
    if (parts.length >= 2) {
      return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
    }
    return parts[0].substring(0, 2).toUpperCase();
  };

  if (loading) {
    return (
      <div className="premium-loader">
        <i className="fa-solid fa-circle-notch fa-spin"></i>
        <p>Chargement du carnet vaccinal en cours...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="vax-error-fullscreen">
        <div className="premium-section-card error-card">
          <i className="fa-solid fa-triangle-exclamation text-danger" style={{fontSize: '2.5rem'}}></i>
          <h2>Erreur de chargement</h2>
          <p>{error}</p>
          <button onClick={() => navigate('/dashboard')} className="btn-vax-action btn-action-danger" style={{marginTop: '15px', maxWidth: '220px'}}>
            Retour au Tableau de Bord
          </button>
        </div>
      </div>
    );
  }

  // Vérifie si une date au format "JJ/MM/AAAA" correspond à aujourd'hui
const isToday = (dateString) => {
  if (!dateString || dateString === "N/A") return false;

  // Récupère la date locale d'aujourd'hui
  const today = new Date();
  const day = String(today.getDate()).padStart(2, '0');
  const month = String(today.getMonth() + 1).padStart(2, '0'); // Janvier est 0
  const year = today.getFullYear();

  const todayString = `${day}/${month}/${year}`;
  return dateString === todayString;
};

  return (
    <div className="profile-wrapper-raw">
      
      {/* HEADER BIOGRAPHIQUE */}
      <header className="hero-profile">
        <div className="hero-top">
          <div className="profile-avatar"><span>{getInitials(childData.nom)}</span></div>
          <div className="profile-main-info">
            <h1>{childData.nom}</h1>
            <span className="id-badge">ID: {idChild}</span>
          </div>
          <button onClick={handlePrintQR} className="btn-print">
            <i className="fa-solid fa-print"></i>
            <span>Imprimer QR</span>
          </button>
        </div>
        
        <div className="profile-meta-grid">
          <div className="meta-item">
            <span className="meta-label">Date de Naissance</span>
            <span className="meta-value">{childData.dateNaissance}</span>
          </div>
          <div className="meta-item">
            <span className="meta-label">Âge Actuel</span>
            <span className="meta-value">{childData.age}</span>
          </div>
          <div className="meta-item">
            <span className="meta-label">Sexe</span>
            <span className="meta-value">{childData.sexe}</span>
          </div>
        </div>
      </header>

      {/* COMPOSANT FILIATION & PARENTS */}
      <section className="premium-section-card">
        <h3><i className="fa-solid fa-users"></i> Responsables Légaux & Filiation</h3>
        <div className="parents-grid">
          <div className="parent-box">
            <span className="parent-role"><i className="fa-solid fa-person-breastfeeding"></i> Mère</span>
            <p className="parent-name">{childData.parents.mere.nom}</p>
            <a href={`tel:${childData.parents.mere.tel}`} className="parent-phone"><i className="fa-solid fa-phone"></i> {childData.parents.mere.tel}</a>
          </div>
          <div className="parent-box">
            <span className="parent-role"><i className="fa-solid fa-person"></i> Père</span>
            <p className="parent-name">{childData.parents.pere.nom}</p>
            <a href={`tel:${childData.parents.pere.tel}`} className="parent-phone"><i className="fa-solid fa-phone"></i> {childData.parents.pere.tel}</a>
          </div>
        </div>
        <div className="address-box">
          <span className="meta-label">Adresse de résidence</span>
          <p className="address-value"><i className="fa-solid fa-location-dot"></i> {childData.parents.adresse}</p>
        </div>
      </section>

      {/* SECTION 1 : VACCINS EN RETARD */}
      <section className="dashboard-section">
        <div className="section-header">
          <h2><i className="fa-solid fa-triangle-exclamation text-danger"></i> Vaccins en retard</h2>
          {childData.vaccinsEnRetard.length > 0 && (
            <span className="counter-danger">{childData.vaccinsEnRetard.length} Alertes</span>
          )}
        </div>
        
        {childData.vaccinsEnRetard.length === 0 ? (
          <div className="vax-empty-state state-success">
            <div className="empty-icon-wrapper"><i className="fa-solid fa-shield-cat"></i></div>
            <h4>Aucun vaccin en retard</h4>
            <p>Excellent ! L'enfant est parfaitement protégé et à jour dans son calendrier vaccinal PEV.</p>
          </div>
        ) : (
          <div className="vax-cards-grid">
            {childData.vaccinsEnRetard.map((vaccin) => (
              <div key={vaccin.id} className="vax-premium-card card-danger">
                <div className="vax-card-upper">
                  <div className="vax-badge-row">
                    <span className={`dose-tag ${vaccin.tag}`}>{vaccin.dose}</span>
                    <span className="alert-time-tag">En retard</span>
                  </div>
                  <h3>{vaccin.nom}</h3>
                  <p className="vax-date-info">Échéance dépassée : <strong className="text-danger">{vaccin.echeance}</strong></p>
                </div>
                
                <div className="vax-card-footer">
                  {vaccin.rendez_vous_programme ? (
                    <span className="badge-status-scheduled">
                      <i className="fa-solid fa-calendar-check"></i> Rattrapage programmé le {vaccin.rendez_vous_programme}
                    </span>
                  ) : (
                    <div className="vax-dual-actions">
                      {/* Action direct d'administration dépend du booléen 'peut_vacciner' généré par Django */}
                      <button 
                        disabled={!vaccin.peut_vacciner}
                        onClick={() => { setSelectedVaccin(vaccin); setModalError(''); setShowVaccinateModal(true); }} 
                        className={`btn-vax-action ${vaccin.peut_vacciner ? 'btn-execute-direct' : 'btn-action-disabled'}`}
                      >
                        <i className="fa-solid fa-syringe"></i> Vacciner
                      </button>
                      
                     {/* Programmation de RDV dépend de 'peut_etre_programme' */}
                      <button 
                        disabled={!vaccin.peut_etre_programme}
                        onClick={() => { setSelectedVaccin(vaccin); setModalError(''); setShowScheduleModal(true); }} 
                        className={`btn-vax-action ${vaccin.peut_etre_programme ? 'btn-schedule-direct' : 'btn-action-disabled'}`}
                      >
                        <i className="fa-solid fa-calendar-plus"></i> Programmer
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* SECTION 2 : PROCHAINS RENDEZ-VOUS / SUGGESTIONS CHRONOLOGIQUES */}
      <section className="dashboard-section">
        <div className="section-header">
          <h2><i className="fa-solid fa-calendar-days"></i> Prochains rendez-vous et prévisions</h2>
        </div>
        {childData.prochainsRDV.length === 0 ? (
          <div className="vax-empty-state state-neutral">
            <div className="empty-icon-wrapper"><i className="fa-solid fa-calendar-xmark"></i></div>
            <h4>Aucun rendez-vous planifié</h4>
            <p>Aucune session de vaccination ni cible future n'est enregistrée pour le moment.</p>
          </div>
        ) : (
          <div className="vax-cards-grid">
            {childData.prochainsRDV.map(rdv => (
              <div key={rdv.id} className="vax-premium-card card-upcoming">
                <div className="vax-card-upper">
                  <div className="vax-badge-row">
                    <span className="rdv-date-badge"><i className="fa-solid fa-clock"></i> Date cible : {rdv.date}</span>
                  </div>
                  <h3>{rdv.titre}</h3>
                  <p className="vax-desc-info">{rdv.desc}</p>
                </div>
                <div className="vax-card-footer">
                 <button 
  disabled={!isToday(rdv.date) || childData.vaccinsEnRetard.length > 0}
  onClick={() => { setSelectedVaccin({ id: rdv.vaccin_id, nom: rdv.titre }); setModalError(''); setShowVaccinateModal(true); }} 
  className={`btn-vax-action ${isToday(rdv.date) && childData.vaccinsEnRetard.length === 0 ? 'btn-execute-direct' : 'btn-action-disabled'}`}
  title={
    childData.vaccinsEnRetard.length > 0 
      ? "Action bloquée : Traitez d'abord les vaccins en retard de l'enfant" 
      : !isToday(rdv.date) 
        ? "L'enregistrement n'est disponible que le jour prévu du rendez-vous" 
        : ""
  }
>
  <i className="fa-solid fa-syringe"></i> Enregistrer l'acte
</button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* SECTION 3 : HISTORIQUE DES VACCINS REÇUS */}
      <section className="dashboard-section">
        <div className="section-header">
          <h2><i className="fa-solid fa-circle-check text-success"></i> Historique des vaccins reçus</h2>
        </div>
        {childData.historique.length === 0 ? (
          <div className="vax-empty-state state-warning">
            <div className="empty-icon-wrapper"><i className="fa-solid fa-folder-open"></i></div>
            <h4>Historique vierge</h4>
            <p>Cet enfant n'a pas encore reçu de vaccin enregistré dans ce système.</p>
          </div>
        ) : (
          <div className="vax-cards-grid">
            {childData.historique.map(item => (
              <div key={item.id} className="vax-premium-card card-success">
                <div className="vax-card-upper">
                  <div className="vax-badge-row">
                    <span className="badge-status-received"><i className="fa-solid fa-check"></i> Reçu</span>
                    <span className="location-tag-badge">{item.centre}</span>
                  </div>
                  <h3>{item.nom}</h3>
                  <p className="vax-date-info">Administré le <strong>{item.date}</strong></p>
                </div>
                <div className="vax-card-footer flex-end-footer">
                  <span className="agent-signature-text"><i className="fa-solid fa-user-md"></i> {item.agent}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* ==========================================
          MODAL 1 : ACTE DE VACCINATION (AVEC LOT)
          ========================================== */}
      {showVaccinateModal && (
        <div className="vax-modal-overlay">
          <div className="vax-modal-card">
            <div className="vax-modal-header">
              <h3><i className="fa-solid fa-syringe"></i> Enregistrer l'administration</h3>
              <button type="button" className="close-modal-x" onClick={() => setShowVaccinateModal(false)}>&times;</button>
            </div>
            <form onSubmit={handleVaccinateSubmit}>
              <div className="vax-modal-body">
                <p className="modal-subtitle">Vaccin injecté : <strong>{selectedVaccin?.nom}</strong></p>
                
                {modalError && <div className="modal-error-box"><i className="fa-solid fa-circle-exclamation"></i> {modalError}</div>}
                {modalSuccess && (<div className="modal-success-box"><i className="fa-solid fa-circle-check"></i> <span>{modalSuccess}</span></div>)}
                <div className="modal-input-group">
                  <label>Numéro de Lot (Information obligatoire)</label>
                  <input 
                    type="text" 
                    required 
                    value={numLot} 
                    onChange={(e) => setNumLot(e.target.value)} 
                    placeholder="Ex: LN-2026-BCG-02"
                  />
                </div>
              </div>
              <div className="vax-modal-footer">
                <button type="button" className="btn-modal-cancel" onClick={() => setShowVaccinateModal(false)}>Annuler</button>
                <button type="submit" className="btn-modal-confirm btn-vax-green" disabled={modalSubmitLoading}>
                  {modalSubmitLoading ? "Enregistrement..." : "Confirmer l'injection"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==========================================
          MODAL 2 : PLANIFIER UN RENDEZ-VOUS (VALIDATION BACKEND CHRONOLOGIQUE)
          ========================================== */}
      {showScheduleModal && (
        <div className="vax-modal-overlay">
          <div className="vax-modal-card">
            <div className="vax-modal-header">
              <h3><i className="fa-solid fa-calendar-plus"></i> Fixer un rendez-vous</h3>
              <button type="button" className="close-modal-x" onClick={() => setShowScheduleModal(false)}>&times;</button>
            </div>
            <form onSubmit={handleScheduleSubmit}>
              <div className="vax-modal-body">
                <p className="modal-subtitle">Programmation : <strong>{selectedVaccin?.nom}</strong></p>
                
                {modalError && (
                  <div className="modal-error-box locked-warning">
                    <i className="fa-solid fa-circle-xmark"></i> 
                    <div>
                      <strong>Blocage Chronologique :</strong>
                      <p>{modalError}</p>
                    </div>
                  </div>
                )}
                
                <div className="modal-input-group">
                  <label>Date retenue pour le rattrapage</label>
                  <input 
                    type="date" 
                    required 
                    value={dateRattrapage} 
                    onChange={(e) => setDateRattrapage(e.target.value)} 
                  />
                </div>
              </div>
              <div className="vax-modal-footer">
                <button type="button" className="btn-modal-cancel" onClick={() => setShowScheduleModal(false)}>Annuler</button>
                <button type="submit" className="btn-modal-confirm btn-vax-blue" disabled={modalSubmitLoading}>
                  {modalSubmitLoading ? "Contrôle en cours..." : "Valider le rendez-vous"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}

export default ChildProfile;