import React, { useState } from 'react';

function ZoneIdentification({ onSearch, onScan, onRegisterNew }) {
  const [childId, setChildId] = useState('');
  const [phone, setPhone] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (childId.trim() || phone.trim()) onSearch({ childId, phone });
  };

  return (
    <section className="search-section">
      <div className="section-title-container">
        <h2>Identification de l'enfant</h2>
        <p>Scannez le QR code ou recherchez le dossier pour enregistrer un vaccin</p>
      </div>

      {/* Alignement horizontal pour mieux occuper l'espace */}
      <div className="identification-grid">
        
        {/* Bloc QR Code */}
        <div className="card qr-card-box">
          <div className="qr-scanner-content">
            <div className="qr-icon-animation">📷</div>
            <h3>Scanner un QR Code</h3>
            <p>Présentez le code de l'enfant devant le lecteur ou la caméra</p>
            <button className="btn btn-primary" onClick={onScan}>
              Lancer le scanner
            </button>
          </div>
        </div>

        {/* Bloc Saisie Manuelle */}
        <div className="card manual-search-box">
          <h3>Recherche Alternative</h3>
          <form onSubmit={handleSubmit} className="search-form">
            <div className="form-group">
              <label>Identifiant de l'enfant</label>
              <input 
                type="text" 
                placeholder="Ex: EF-2026-8942"
                value={childId}
                onChange={(e) => setChildId(e.target.value)}
              />
            </div>
            
            <div className="form-group">
              <label>Téléphone d'un parent (Père / Mère)</label>
              <input 
                type="tel" 
                placeholder="Ex: +229 01XXXXXXXX"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />
            </div>

            <button type="submit" className="btn btn-secondary">
              Rechercher le dossier
            </button>
          </form>
        </div>
      </div>

      {/* Zone du bouton d'action principale tout en bas */}
      <div className="registration-trigger-zone">
        <div className="trigger-text">
          <span>L'enfant n'a pas encore de compte dans le système ?</span>
        </div>
        <button className="btn btn-success" onClick={onRegisterNew}>
          + Créer un nouveau carnet de vaccination
        </button>
      </div>
    </section>
  );
}

export default ZoneIdentification;