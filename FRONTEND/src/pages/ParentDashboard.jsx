import React, { useState, useEffect, useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import './ParentDashboard.css';
import { AuthContext } from '../AuthContext';

export default function ParentDashboard() {
  const [data, setData] = useState(null);
  const [selectedEnfantId, setSelectedEnfantId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState('suivi');
  const [notifications, setNotifications] = useState([]);
  const [notifLoading, setNotifLoading] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showQrModal, setShowQrModal] = useState(false);
  const [phoneInput, setPhoneInput] = useState('');
  const [adresseInput, setAdresseInput] = useState('');
  const [isUpdating, setIsUpdating] = useState(false);
  const { logout } = useContext(AuthContext);
  const navigate = useNavigate();

  useEffect(() => {
    const token = localStorage.getItem('accessToken');
    if(!token) {
      navigate('/role_selection_page');
      return;
    }
    const fetchParentData = async () => {
      try {
        const response = await fetch('http://127.0.0.1:8000/api/espace-parent/', {
          headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' }
        });
        if (!response.ok) throw new Error("Impossible de charger les données du carnet.");
        const resData = await response.json();
        if (resData.error) throw new Error(resData.error);
        setData(resData);
        setPhoneInput(resData.tel_parent || '');
        setAdresseInput(resData.adresse || '');
        if (resData.enfants?.length > 0) setSelectedEnfantId(resData.enfants[0].id);
      } catch (err) { setError(err.message); }
      finally { setLoading(false); }
    };
    fetchParentData();
  }, []);

  const handleUpdateInfos = async (e) => {
    e.preventDefault();
    setIsUpdating(true);
    try {
      const token = localStorage.getItem('accessToken');
      const response = await fetch('http://127.0.0.1:8000/api/parent/update/', {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ telephone: phoneInput, adresse: adresseInput })
      });
      if (!response.ok) throw new Error("Erreur lors de la mise à jour.");
      setData(prev => ({ ...prev, tel_parent: phoneInput, adresse: adresseInput }));
      setShowEditModal(false);
    } catch (err) { alert(err.message); }
    finally { setIsUpdating(false); }
  };

  const consulter_rappels = async () => {
    try {
      setNotifLoading(true);
      const token = localStorage.getItem('accessToken');
      const response = await fetch(`http://127.0.0.1:8000/api/notifications/${currentEnfant.id}/`, {
        method: 'GET',
        headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' }
      });
      if (!response.ok) throw new Error("Erreur lors de la récupération des notifications.");
      const data = await response.json();
      setNotifications(data.notifications || []);
      setActiveTab('rappels');
    } catch (err) {
      console.error(err.message);
    } finally {
      setNotifLoading(false);
    }
  };

  // Icône et style selon le type de notification
 const getNotifStyle = (type) => {
  switch (type) {
    case 'vaccination':
      return { icon: 'fa-solid fa-syringe',        cssClass: 'pd-sms--green',     label: 'Vaccination enregistrée' };
    case 'rattrapage':
      return { icon: 'fa-solid fa-calendar-plus',  cssClass: 'pd-sms--amber',     label: 'Rendez-vous de rattrapage' };
    case 'retard':
      return { icon: 'fa-solid fa-triangle-exclamation', cssClass: 'pd-sms--alert', label: 'Alerte retard vaccinal' };
    case 'a_venir_j7':
      return { icon: 'fa-solid fa-calendar-check', cssClass: 'pd-sms--delivered', label: 'Rappel — dans 7 jours' };
    case 'a_venir_j1':
      return { icon: 'fa-solid fa-bell',           cssClass: 'pd-sms--amber',     label: 'Rappel — demain' };
    default:
      return { icon: 'fa-solid fa-comment-sms',    cssClass: 'pd-sms--delivered', label: 'Notification' };
  }
};

  if (loading) return (
    <div className="pd-loader">
      <div className="pd-loader-ring"></div>
      <p>Chargement de votre espace…</p>
    </div>
  );

  if (error) return (
    <div className="pd-error">
      <i className="fa-solid fa-triangle-exclamation"></i>
      <p>{error}</p>
    </div>
  );

  const currentEnfant = data.enfants.find(e => e.id === selectedEnfantId) || data.enfants[0];

  const getInitials = (name) => {
    if (!name) return '?';
    const p = name.trim().split(' ');
    return p.length >= 2 ? (p[0][0] + p[p.length - 1][0]).toUpperCase() : p[0].substring(0, 2).toUpperCase();
  };

  return (
    <div className="pd-root">

      {/* ══ HEADER ══════════════════════════════════════════════════ */}
      <header className="pd-header">
        <div className="pd-header-brand">
          <div className="pd-brand-icon"><i className="fa-solid fa-shield-halved"></i></div>
          <div>
            <span className="pd-brand-name">CarnetVax</span>
            <span className="pd-brand-sub">Espace Parent</span>
          </div>
        </div>

        <div className="pd-header-profile">
          <div className="pd-profile-meta">
            <span className="pd-profile-name">{data.nom_parent}</span>
            <span className="pd-profile-detail">
              <i className="fa-solid fa-phone"></i> {data.tel_parent}
              &nbsp;·&nbsp;
              <i className="fa-solid fa-location-dot"></i> {data.adresse}
            </span>
          </div>
          <button className="pd-edit-btn" onClick={() => setShowEditModal(true)}>
            <i className="fa-solid fa-pen"></i>
            <span>Modifier</span>
          </button>
          <button className="pd-logout-btn" onClick={() => { logout(); navigate('/role_selection_page'); }}>
            <i className="fa-solid fa-right-from-bracket"></i>
            <span>Déconnexion</span>
          </button>
          <div className="pd-avatar">{getInitials(data.nom_parent)}</div>
        </div>
      </header>

      {/* ══ HÉRO ENFANT ═════════════════════════════════════════════ */}
      <section className="pd-hero">
        <div className="pd-hero-inner">

          <div className="pd-child-selector">
            <span className="pd-selector-label">Enfant suivi</span>
            <div className="pd-child-pills">
              {data.enfants.map(enfant => (
                <button
                  key={enfant.id}
                  className={`pd-child-pill ${currentEnfant.id === enfant.id ? 'pd-child-pill--active' : ''}`}
                  onClick={() => { setSelectedEnfantId(enfant.id); setActiveTab('suivi'); setNotifications([]); }}
                >
                  <i className={`fa-solid ${enfant.sexe === 'M' ? 'fa-child-pulse' : 'fa-child-dress'}`}></i>
                  {enfant.firstname} {enfant.lastname}
                </button>
              ))}
            </div>
          </div>

          {currentEnfant && (
            <div className="pd-hero-cards">

              <div className="pd-summary-card pd-rdv-card">
                <div className="pd-summary-card-icon">
                  <i className="fa-solid fa-calendar-check"></i>
                </div>
                <div>
                  <span className="pd-summary-label">Prochain rendez-vous</span>
                  <p className="pd-summary-value">{currentEnfant.prochain_rdv?.date || 'Aucun requis'}</p>
                  <p className="pd-summary-hint">{currentEnfant.prochain_rdv?.titre || 'Calendrier vaccinal à jour'}</p>
                </div>
              </div>

              <div className="pd-summary-card pd-status-card">
                <div className="pd-summary-card-icon">
                  <i className="fa-solid fa-shield-virus"></i>
                </div>
                <div>
                  <span className="pd-summary-label">Statut vaccinal</span>
                  <p className={`pd-summary-value ${currentEnfant.retards?.length > 0 ? 'pd-status--warn' : 'pd-status--ok'}`}>
                    {currentEnfant.retards?.length > 0
                      ? `${currentEnfant.retards.length} retard${currentEnfant.retards.length > 1 ? 's' : ''}`
                      : 'À jour'}
                  </p>
                  <p className="pd-summary-hint">
                    {currentEnfant.historique?.length || 0} dose{(currentEnfant.historique?.length || 0) !== 1 ? 's' : ''} administrée{(currentEnfant.historique?.length || 0) !== 1 ? 's' : ''}
                  </p>
                </div>
              </div>

              <div className="pd-summary-card pd-qr-card" onClick={() => setShowQrModal(true)} role="button" tabIndex={0}>
                <div className="pd-qr-card-left">
                  <span className="pd-summary-label">Attestation vaccinale</span>
                  <p className="pd-summary-value">Afficher le QR Code</p>
                  <p className="pd-summary-hint">À présenter en clinique</p>
                </div>
                <div className="pd-qr-card-icon">
                  <i className="fa-solid fa-qrcode"></i>
                </div>
              </div>

            </div>
          )}
        </div>
      </section>

      {/* ══ CORPS PRINCIPAL ══════════════════════════════════════════ */}
      {currentEnfant && (
        <main className="pd-main">

          <div className="pd-tabs">
            <button
              className={`pd-tab ${activeTab === 'suivi' ? 'pd-tab--active' : ''}`}
              onClick={() => setActiveTab('suivi')}
            >
              <i className="fa-solid fa-notes-medical"></i>
              Carnet de suivi
            </button>
            <button
              className={`pd-tab ${activeTab === 'rappels' ? 'pd-tab--active' : ''}`}
              onClick={consulter_rappels}
            >
              <i className="fa-solid fa-comment-dots"></i>
              Notifications
              {notifLoading && <i className="fa-solid fa-spinner fa-spin pd-tab-spinner"></i>}
            </button>
          </div>

          <div className="pd-content-grid">

            <div className="pd-col-main">
              {activeTab === 'suivi' ? (
                <>
                  {/* Retards */}
                  <div className="pd-card">
                    <div className="pd-card-head">
                      <div className="pd-card-head-icon pd-icon--warn">
                        <i className="fa-solid fa-circle-exclamation"></i>
                      </div>
                      <h3 className="pd-card-title">Vaccins en retard</h3>
                    </div>
                    {!currentEnfant.retards || currentEnfant.retards.length === 0 ? (
                      <div className="pd-empty pd-empty--success">
                        <i className="fa-solid fa-circle-check"></i>
                        <p>Aucun retard — {currentEnfant.firstname} est à jour !</p>
                      </div>
                    ) : (
                      <div className="pd-retard-list">
                        {currentEnfant.retards.map((r, i) => (
                          <div key={i} className={`pd-retard-item ${r.tag === 'tag-critical' ? 'pd-retard--critical' : 'pd-retard--warn'}`}>
                            <div className="pd-retard-dot"></div>
                            <div className="pd-retard-body">
                              <span className="pd-retard-name">{r.nom}</span>
                              <span className="pd-retard-date">Échéance dépassée : {r.echeance}</span>
                            </div>
                            <span className="pd-retard-badge">Retardé</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Historique */}
                  <div className="pd-card">
                    <div className="pd-card-head">
                      <div className="pd-card-head-icon pd-icon--amber">
                        <i className="fa-solid fa-syringe"></i>
                      </div>
                      <h3 className="pd-card-title">Doses administrées</h3>
                    </div>
                    {!currentEnfant.historique || currentEnfant.historique.length === 0 ? (
                      <div className="pd-empty pd-empty--neutral">
                        <i className="fa-solid fa-folder-open"></i>
                        <p>Aucune vaccination enregistrée pour {currentEnfant.firstname}.</p>
                      </div>
                    ) : (
                      <div className="pd-timeline">
                        {currentEnfant.historique.map((acte, i) => (
                          <div key={i} className="pd-timeline-item">
                            <div className="pd-timeline-spine">
                              <div className="pd-timeline-dot"></div>
                              {i < currentEnfant.historique.length - 1 && <div className="pd-timeline-line"></div>}
                            </div>
                            <div className="pd-timeline-card">
                              <div className="pd-timeline-top">
                                <span className="pd-timeline-vaccin">{acte.nom}</span>
                                <span className="pd-timeline-date">{acte.date}</span>
                              </div>
                              <span className="pd-timeline-agent">
                                <i className="fa-solid fa-user-nurse"></i> {acte.agent}
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </>
              ) : (
                /* ── Notifications ── */
                <div className="pd-card">
                  <div className="pd-card-head">
                    <div className="pd-card-head-icon pd-icon--amber">
                      <i className="fa-solid fa-bell"></i>
                    </div>
                    <h3 className="pd-card-title">Notifications</h3>
                  </div>

                  {notifications.length === 0 ? (
                    <div className="pd-empty pd-empty--neutral">
                      <i className="fa-solid fa-bell-slash"></i>
                      <p>Aucune notification pour {currentEnfant.firstname}.</p>
                    </div>
                  ) : (
                    <div className="pd-sms-list">
                      {notifications.map((notif, i) => {
                        const style = getNotifStyle(notif.type);
                        return (
                          <div key={i} className={`pd-sms-item ${style.cssClass}`}>
                            <div className="pd-sms-bullet">
                              <i className={style.icon}></i>
                            </div>
                            <div className="pd-sms-body">
                              <div className="pd-sms-header">
                                <span className="pd-sms-type-label">{style.label}</span>
                                <span className="pd-sms-time">{notif.created_at}</span>
                              </div>
                              <p>{notif.content}</p>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Colonne latérale */}
            <div className="pd-col-side">

              <div className="pd-card pd-card--side">
                <div className="pd-card-head">
                  <div className="pd-card-head-icon pd-icon--amber">
                    <i className="fa-solid fa-lightbulb"></i>
                  </div>
                  <h3 className="pd-card-title">Conseils aux parents</h3>
                </div>
                <div className="pd-advice-list">
                  <div className="pd-advice-item">
                    <h5>Fièvre ou gonflement ?</h5>
                    <p>Une légère réaction est normale après l'injection. Hydratez l'enfant et appliquez une compresse fraîche.</p>
                  </div>
                  <div className="pd-advice-item">
                    <h5>Le QR Code est unique</h5>
                    <p>Ce code numérique est le carnet officiel au Bénin. Conservez-le pour les contrôles en crèche ou scolarité.</p>
                  </div>
                </div>
              </div>

              <div className="pd-card pd-card--side">
  <div className="pd-card-head">
    <div className="pd-card-head-icon pd-icon--amber">
      <i className="fa-solid fa-calendar-days"></i>
    </div>
    <h3 className="pd-card-title">Calendrier de vaccination</h3>
  </div>

  {currentEnfant.calendrier && Object.keys(currentEnfant.calendrier).length > 0 ? (
    <div className="pd-pev-table-wrap">
      <table className="pd-pev-table">
        <thead>
          <tr><th>Date</th><th>Vaccins prévus</th></tr>
        </thead>
        <tbody>
          {Object.entries(currentEnfant.calendrier).map(([date, vaccins], i) => (
            <tr key={i}>
              <td>{date}</td>
              <td>{vaccins.join(' · ')}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  ) : (
    <div className="pd-empty pd-empty--success">
      <i className="fa-solid fa-circle-check"></i>
      <p>Aucun rendez-vous à venir pour {currentEnfant.firstname}.</p>
    </div>
  )}
</div>
            </div>
          </div>
        </main>
      )}

      {/* ══ MODAL MODIFICATION ═══════════════════════════════════════ */}
      {showEditModal && (
        <div className="pd-overlay" onClick={() => setShowEditModal(false)}>
          <div className="pd-modal" onClick={e => e.stopPropagation()}>
            <div className="pd-modal-head">
              <h3>Modifier mes coordonnées</h3>
              <button className="pd-modal-close" onClick={() => setShowEditModal(false)}>
                <i className="fa-solid fa-xmark"></i>
              </button>
            </div>
            <form onSubmit={handleUpdateInfos} className="pd-modal-form">
              <div className="pd-modal-field">
                <label>Numéro de téléphone</label>
                <input type="tel" value={phoneInput} onChange={e => setPhoneInput(e.target.value)} required />
              </div>
              <div className="pd-modal-field">
                <label>Adresse (Ville / Quartier)</label>
                <input type="text" value={adresseInput} onChange={e => setAdresseInput(e.target.value)} required />
              </div>
              <div className="pd-modal-actions">
                <button type="button" className="pd-btn-cancel" onClick={() => setShowEditModal(false)}>Annuler</button>
                <button type="submit" className="pd-btn-save" disabled={isUpdating}>
                  {isUpdating ? <><i className="fa-solid fa-spinner fa-spin"></i> Enregistrement…</> : 'Enregistrer'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ══ MODAL QR CODE ════════════════════════════════════════════ */}
      {showQrModal && currentEnfant && (
        <div className="pd-overlay" onClick={() => setShowQrModal(false)}>
          <div className="pd-modal pd-modal--qr" onClick={e => e.stopPropagation()}>
            <div className="pd-modal-head">
              <h3>Attestation de vaccination</h3>
              <button className="pd-modal-close" onClick={() => setShowQrModal(false)}>
                <i className="fa-solid fa-xmark"></i>
              </button>
            </div>
            <p className="pd-modal-sub">
              Carnet numérique de <strong>{currentEnfant.firstname} {currentEnfant.lastname}</strong>
            </p>
            <div className="pd-qr-frame">
              <img src={`http://127.0.0.1:8000${currentEnfant.qrcode_url}`} alt="QR Code vaccinal officiel" />
            </div>
            <div className="pd-qr-certified">
              <i className="fa-solid fa-shield-halved"></i>
              Certifié conforme — Ministère de la Santé du Bénin
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
