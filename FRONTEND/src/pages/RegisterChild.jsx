import React, { useState } from 'react';
import './RegisterChild.css';
import { useNavigate } from 'react-router-dom';

export default function RegisterChild() {
  // --- État du Formulaire ---
  const [formData, setFormData] = useState({
    firstname: '',
    lastname: '',
    date_naissance: '',
    sexe: 'M',
    nom_maman: '',
    nom_papa: '',
    phone_maman: '',
    phone_papa: '',
    commune: '',
    adresse: ''
  });

  const navigate=useNavigate()

  // --- États de l'application ---
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [qrCodeUrl, setQrCodeUrl] = useState(''); // Stocke le chemin du QR Code renvoyé par le Back
  const [createdEnfantId, setCreatedEnfantId] = useState(null);

  // --- Liste des Communes du Bénin (Exemple d'intégration locale) ---
  const communesBenin = [
    "Cotonou", "Abomey-Calavi", "Porto-Novo", "Parakou", "Ouidah", 
    "Bohicon", "Abomey", "Natitingou", "Kandi", "Lokossa"
  ];

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    const token = localStorage.getItem('accessToken');

    fetch('http://127.0.0.1:8000/api/enfants/enregistrer/', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify(formData)
    })
    .then((res) => {
      if (!res.ok) throw new Error("Erreur lors de l'enregistrement. Vérifiez les champs.");
      return res.json();
    })
    .then((data) => {
      if(data.qrcode_url){
        setQrCodeUrl(`http://127.0.0.1:8000${data.qrcode_url}`);
        setCreatedEnfantId(data.enfant_id);
      }
      if(data.error){
        setError(data.error);
      }
    })
    .catch((err) => setError(err.message))
    .finally(() => setLoading(false));
  };

const imprimerQRCode = () => {
  const fenetreImpression = window.open('', '_blank');
  
  fenetreImpression.document.write(`
    <html>
      <head>
        <title>Impression QR Code — CarnetVax</title>
        <style>
          body { display: flex; flex-direction: column; align-items: center; justify-content: center; height: 100vh; font-family: sans-serif; }
          img { width: 250px; height: 250px; }
          h2 { margin-top: 20px; color: #065f46; }
        </style>
      </head>
      <body>
        <img src="${qrCodeUrl}" alt="QR Code Enfant" id="qrcode" />
        
        <script>
          // On attend que l'image soit totalement chargée
          document.getElementById('qrcode').onload = function() {
            window.print();
            window.close();
          };
        </script>
      </body>
    </html>
  `);
  
  fenetreImpression.document.close();
};

  const voirCarnetEnfant = () => {
    navigate(`/${createdEnfantId}/*`);
  };

  const retournerAuDashboard = () => {
    navigate("/dashboard_agent");
  };

  return (
    <div className="agent-layout">
      {/* TOPBAR */}
      <header className="agent-topbar">
        <div className="topbar-brand">
          <i className="fa-solid fa-house-medical-flag"></i>
          <h2>CarnetVax-Benin <span>— Enregistrement Civil</span></h2>
        </div>
        <button type="button" className="back-dash-btn" onClick={retournerAuDashboard}>
          <i className="fa-solid fa-arrow-left"></i> Tableau de bord
        </button>
      </header>

      {/* ZONE CENTRALE DE RECHERCHE / ENREGISTREMENT */}
      <main className="agent-main-content">
        <div className="form-panel-container">
          <div className="form-header">
            <i className="fa-solid fa-baby-carriage"></i>
            <div>
              <h3>Fiche d'Admission de l'Enfant</h3>
              <p>Renseignez scrupuleusement les informations. Un QR Code unique sera généré automatiquement à la validation.</p>
            </div>
          </div>

          {error && <div className="form-error-alert"><i className="fa-solid fa-triangle-exclamation"></i> {error}</div>}

          <form onSubmit={handleSubmit} className="fluid-vax-form">
            
            {/* SECTION 1 : IDENTITY */}
            <h4 className="form-section-title"><i className="fa-solid fa-id-card"></i> Identité de l'Enfant</h4>
            <div className="form-fields-grid">
              <div className="input-group">
                <label>Prénom de l'enfant</label>
                <input type="text" name="firstname" required value={formData.firstname} onChange={handleChange} placeholder="Ex: Jean" />
              </div>
              <div className="input-group">
                <label>Nom de famille</label>
                <input type="text" name="lastname" required value={formData.lastname} onChange={handleChange} placeholder="Ex: Dossou" />
              </div>
              <div className="input-group">
                <label>Date de Naissance</label>
                <input type="date" name="date_naissance" required value={formData.date_naissance} onChange={handleChange} />
              </div>
              <div className="input-group">
                <label>Sexe</label>
                <select name="sexe" value={formData.sexe} onChange={handleChange}>
                  <option value="M">Masculin (M)</option>
                  <option value="F">Féminin (F)</option>
                </select>
              </div>
            </div>

            {/* SECTION 2 : PARENTS */}
            <h4 className="form-section-title"><i className="fa-solid fa-people-roof"></i> Filiation & Contacts Directs</h4>
            <div className="form-fields-grid columns-2">
              <div className="input-group">
                <label>Nom Complet de la Mère</label>
                <input type="text" name="nom_maman" required value={formData.nom_maman} onChange={handleChange} placeholder="Prénom et Nom de la mère" />
              </div>
              <div className="input-group">
                <label>Numéro de Téléphone Mère</label>
                <input type="text" name="phone_maman" required value={formData.phone_maman} onChange={handleChange} placeholder="Ex: +229 97000000" />
              </div>
              <div className="input-group">
                <label>Nom Complet du Père</label>
                <input type="text" name="nom_papa" required value={formData.nom_papa} onChange={handleChange} placeholder="Prénom et Nom du père" />
              </div>
              <div className="input-group">
                <label>Numéro de Téléphone Père</label>
                <input type="text" name="phone_papa" required value={formData.phone_papa} onChange={handleChange} placeholder="Ex: +229 95000000" />
              </div>
            </div>

            {/* SECTION 3 : GEOGRAPHY */}
            <h4 className="form-section-title"><i className="fa-solid fa-location-dot"></i> Résistance Territoriale</h4>
            <div className="form-fields-grid columns-1">
              <div className="input-group">
                <label>Commune de résidence de l'enfant</label>
                <select name="commune" required value={formData.commune} onChange={handleChange}>
                  <option value="">-- Sélectionner la commune --</option>
                  {communesBenin.map((c, i) => <option key={i} value={c}>{c}</option>)}
                </select>
              </div>
            </div>

            <div className="input-group">
    <label>Adresse précise de résidence</label>
    <input 
      type="text" 
      name="adresse" 
      required 
      value={formData.adresse} 
      onChange={handleChange} 
      placeholder="Ex: Quartier Fidjrossè, Fifadji, maison Gnonlonfoun..." 
    />
  </div>

            <div className="form-submit-zone">
              <button type="submit" className="vax-submit-btn" disabled={loading}>
                {loading ? <><i className="fa-solid fa-spinner fa-spin"></i> Traitement bdd...</> : <><i className="fa-solid fa-qrcode"></i> Enregistrer & Générer le QR Code</>}
              </button>
            </div>
          </form>
        </div>
      </main>

      {/* --- MODAL DE SUCCÈS ET D'AFFICHAGE DU QR CODE --- */}
      {qrCodeUrl && (
        <div className="qrcode-modal-overlay">
          <div className="qrcode-modal-card">
            <div className="modal-success-icon">
              <i className="fa-solid fa-circle-check"></i>
            </div>
            <h3>Enfant Enregistré avec Succès !</h3>
            <p className="modal-desc">Le dossier de <strong>{formData.firstname} {formData.lastname}</strong> est sécurisé.</p>
            
            <div className="qrcode-display-box">
              <img src={qrCodeUrl} alt="QR Code Généré" />
            </div>

            <div className="modal-actions-layout">
              <button type="button" className="modal-btn print-btn" onClick={imprimerQRCode}>
                <i className="fa-solid fa-print"></i> Imprimer le QR Code
              </button>
              <button type="button" className="modal-btn wallet-btn" onClick={voirCarnetEnfant}>
                Ouvrir le Carnet <i className="fa-solid fa-chevron-right"></i>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}