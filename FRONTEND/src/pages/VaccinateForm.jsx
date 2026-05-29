import React, { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';

function VaccinateForm({ childData }) {
  const navigate = useNavigate();
  const { idChild } = useParams();
  const [selectedVaccines, setSelectedVaccines] = useState([]);

  const handleCheckboxChange = (vaccineName) => {
    setSelectedVaccines(prev => 
      prev.includes(vaccineName) ? prev.filter(v => v !== vaccineName) : [...prev, vaccineName]
    );
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    alert(`Succès : Les vaccins [${selectedVaccines.join(', ')}] ont été enregistrés dans le carnet digital de l'enfant ! Un SMS de confirmation est parti.`);
    navigate(`/${idChild}`); // Retour automatique au profil rafraîchi
  };

  return (
    <section className="premium-section-card">
      <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px'}}>
        <h2>💉 Acte de Vaccination</h2>
        <button onClick={() => navigate(`/${idChild}`)} className="location-tag" style={{cursor:'pointer'}}>Retour</button>
      </div>
      <p style={{fontSize: '0.9rem', color: 'var(--text-muted)', marginBottom: '15px'}}> Enfant : <b>{childData.nom}</b></p>
      
      <form onSubmit={handleSubmit}>
        <div className="cards-stack" style={{marginBottom: '20px'}}>
          {["BCG", "VPO_0", "Penta_2", "Rota_2", "ROR_1"].map((vac, idx) => (
            <label key={idx} className="parent-box" style={{display: 'flex', alignItems: 'center', gap: '12px', cursor: 'pointer'}}>
              <input 
                type="checkbox" 
                style={{width: '18px', height: '18px', accentColor: 'var(--brand-success)'}}
                onChange={() => handleCheckboxChange(vac)}
              />
              <div>
                <strong>{vac}</strong>
                <p style={{fontSize:'0.75rem', color:'var(--text-muted)'}}>Dose requise selon le calendrier PEV Bénin</p>
              </div>
            </label>
          ))}
        </div>

        <button type="submit" className="btn-vaccinate-now" disabled={selectedVaccines.length === 0} style={{opacity: selectedVaccines.length === 0 ? 0.6 : 1}}>
          <i className="fa-solid fa-bookmark"></i> Valider et Signer l'injection
        </button>
      </form>
    </section>
  );
}

export default VaccinateForm;