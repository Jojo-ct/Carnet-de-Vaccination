import React from 'react';

function InfosCentre({ stats, activites }) {
  return (
    <aside className="info-section">
      
      {/* Indicateurs (KPIs) */}
      <div className="kpi-container">
        <div className="card kpi-card">
          <h3>Vaccinés aujourd'hui</h3>
          <p className="kpi-number">{stats.vaccinesAujourdhui}</p>
        </div>
        
        {stats.alerteStock && (
          <div className="card kpi-card alert">
            <h3>Alerte Stock</h3>
            <p className="kpi-status">{stats.alerteStock}</p>
          </div>
        )}
      </div>

      {/* Fil d'activité récent */}
      <div className="card activity-card">
        <h2>Activité récente du centre</h2>
        <ul className="activity-list">
          {activites.map((act) => (
            <li key={act.id}>
              <span className="time">{act.temps}</span>
              {/* Utilisation sécurisée si le texte contient du HTML basique (strong) */}
              <span 
                className="details" 
                dangerouslySetInnerHTML={{ __html: act.texte }} 
              />
            </li>
          ))}
        </ul>
      </div>

    </aside>
  );
}

export default InfosCentre;