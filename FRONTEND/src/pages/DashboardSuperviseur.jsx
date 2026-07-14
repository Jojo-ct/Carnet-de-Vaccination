import React, { useState, useEffect, useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import { AuthContext } from '../AuthContext';
import './DashboardSuperviseur.css';

function DashboardSuperviseur() {
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState('apercu');
  const { logout } = useContext(AuthContext);

  useEffect(() => {
    const token = localStorage.getItem('accessToken');
    const fetchDashboard = async () => {
      try {
        setLoading(true);
        const response = await fetch('http://127.0.0.1:8000/api/superviseur/dashboard/', {
          headers: {
            'Authorization': token ? `Bearer ${token}` : '',
            'Content-Type': 'application/json',
          }
        });
        if (!response.ok) throw new Error("Impossible de charger les données.");
        const json = await response.json();
        setData(json);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };
    fetchDashboard();
  }, []);

  const getInitials = (name) => {
    if (!name) return 'SV';
    const parts = name.trim().split(' ');
    return parts.length >= 2
      ? (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
      : parts[0].substring(0, 2).toUpperCase();
  };

  const getCouvertureClass = (taux) => {
    if (taux >= 80) return 'jauge-high';
    if (taux >= 50) return 'jauge-mid';
    return 'jauge-low';
  };

  if (loading) {
    return (
      <div className="sv-loader">
        <div className="sv-loader-spinner"></div>
        <p>Chargement du tableau de bord…</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="sv-error-screen">
        <i className="fa-solid fa-triangle-exclamation"></i>
        <h2>Erreur de chargement</h2>
        <p>{error}</p>
      </div>
    );
  }

  const { commune, superviseur, stats, activite_agents, stocks, rdv_a_venir, couverture_par_vaccin } = data;

  return (
    <div className="sv-wrapper">

      {/* ── EN-TÊTE INSTITUTIONNEL ─────────────────────────────── */}
      <header className="sv-header">
        <div className="sv-header-left">
          <div>
            <h1 className="sv-header-title">CarnetVax</h1>
            <p className="sv-header-sub">Tableau de bord — Superviseur</p>
          </div>
        </div>
      <div className="sv-header-right">
  <div className="sv-commune-badge">
    <i className="fa-solid fa-location-dot"></i>
    Commune de {commune}
  </div>
  <div className="sv-agent-chip">
    <div className="sv-avatar-sm">{getInitials(superviseur)}</div>
    <span>{superviseur}</span>
  </div>
  <button
    className="sv-logout-btn"
    onClick={() => {
      logout();
      navigate('/role_selection_page');
    }}
  >
    <i className="fa-solid fa-right-from-bracket"></i>
    <span>Déconnexion</span>
  </button>
</div>
      </header>

      {/* ── BANDEAU COMMUNE ────────────────────────────────────── */}
      <section className="sv-commune-banner">
        <div className="sv-commune-info">
          <span className="sv-commune-label">Zone de supervision</span>
          <h2 className="sv-commune-name">Commune de {commune}</h2>
          <p className="sv-commune-desc">
            Suivi vaccinal en temps réel — Programme Élargi de Vaccination
          </p>
        </div>
        <div className="sv-couverture-ring">
          <div className="sv-ring-track">
            <svg viewBox="0 0 120 120" className="sv-ring-svg">
              <circle cx="60" cy="60" r="50" className="sv-ring-bg" />
              <circle
                cx="60" cy="60" r="50"
                className={`sv-ring-fill ${getCouvertureClass(stats.taux_couverture)}`}
                strokeDasharray={`${stats.taux_couverture * 3.14} 314`}
                strokeDashoffset="0"
                transform="rotate(-90 60 60)"
              />
            </svg>
            <div className="sv-ring-label">
              <span className="sv-ring-value">{stats.taux_couverture}%</span>
              <span className="sv-ring-caption">couverture</span>
            </div>
          </div>
        </div>
      </section>

      {/* ── CARTES KPI ─────────────────────────────────────────── */}
      <section className="sv-kpi-grid">
        <div className="sv-kpi-card kpi-blue">
          <div className="sv-kpi-icon"><i className="fa-solid fa-children"></i></div>
          <div className="sv-kpi-body">
            <span className="sv-kpi-value">{stats.total_enfants}</span>
            <span className="sv-kpi-label">Enfants enregistrés</span>
          </div>
        </div>
        <div className="sv-kpi-card kpi-green">
          <div className="sv-kpi-icon"><i className="fa-solid fa-shield-virus"></i></div>
          <div className="sv-kpi-body">
            <span className="sv-kpi-value">{stats.total_vaccines}</span>
            <span className="sv-kpi-label">Enfants vaccinés au moins une fois</span>
          </div>
        </div>
        <div className="sv-kpi-card kpi-red">
          <div className="sv-kpi-icon"><i className="fa-solid fa-circle-exclamation"></i></div>
          <div className="sv-kpi-body">
            <span className="sv-kpi-value">{stats.total_en_retard}</span>
            <span className="sv-kpi-label">Enfants en retard</span>
          </div>
        </div>
        <div className="sv-kpi-card kpi-amber">
          <div className="sv-kpi-icon"><i className="fa-solid fa-syringe"></i></div>
          <div className="sv-kpi-body">
            <span className="sv-kpi-value">{stats.vaccinations_7j}</span>
            <span className="sv-kpi-label">Vaccinations (7j)</span>
          </div>
        </div>
        <div className="sv-kpi-card kpi-indigo">
          <div className="sv-kpi-icon"><i className="fa-solid fa-calendar-check"></i></div>
          <div className="sv-kpi-body">
            <span className="sv-kpi-value">{stats.rdv_semaine}</span>
            <span className="sv-kpi-label">RDV (7j)</span>
          </div>
        </div>
      </section>

      {/* ── ONGLETS ────────────────────────────────────────────── */}
      <div className="sv-tabs">
        {[
          { id: 'apercu',  label: 'Aperçu général',      icon: 'fa-chart-pie' },
          { id: 'agents',  label: 'Activité des agents', icon: 'fa-users' },
          { id: 'stocks',  label: 'Stocks vaccins',      icon: 'fa-boxes-stacked' },
          { id: 'rdv',     label: 'Rendez-vous',         icon: 'fa-calendar-days' },
        ].map(tab => (
          <button
            key={tab.id}
            className={`sv-tab-btn ${activeTab === tab.id ? 'active' : ''}`}
            onClick={() => setActiveTab(tab.id)}
          >
            <i className={`fa-solid ${tab.icon}`}></i>
            {tab.label}
          </button>
        ))}
      </div>

      {/* ── CONTENU ONGLET : APERÇU ────────────────────────────── */}
      {activeTab === 'apercu' && (
        <section className="sv-section">
          <div className="sv-section-title">
            <i className="fa-solid fa-chart-pie"></i>
            Synthèse de la couverture vaccinale
          </div>

          <div className="sv-apercu-grid">
            <div className="sv-apercu-card">
              <h4>Taux de couverture global</h4>
              <div className="sv-progress-block">
                <div className="sv-progress-bar-wrap">
                  <div
                    className={`sv-progress-fill ${getCouvertureClass(stats.taux_couverture)}`}
                    style={{ width: `${stats.taux_couverture}%` }}
                  ></div>
                </div>
                <span className="sv-progress-pct">{stats.taux_couverture}%</span>
              </div>
            </div>
            <div className="sv-vaccin-coverage">
  <h4>Couverture par vaccin</h4>
  <div className="sv-coverage-list">
    {couverture_par_vaccin.map((v, i) => (
      <div key={i} className="sv-coverage-row">
        <span className="sv-coverage-nom">{v.vaccin}</span>
        <div className="sv-coverage-bar-wrap">
          <div
            className={`sv-coverage-bar ${getCouvertureClass(v.taux)}`}
            style={{ width: `${v.taux}%` }}
          ></div>
        </div>
        <span className="sv-coverage-pct">{v.taux}%</span>
        <span className="sv-coverage-detail">{v.nb_vaccines}/{v.nb_concernes}</span>
      </div>
    ))}
  </div>
</div>

            <div className="sv-apercu-card">
              <h4>Répartition des enfants</h4>
              <div className="sv-repartition-list">
                <div className="sv-rep-item">
                  <span className="sv-rep-dot dot-green"></span>
                  <span className="sv-rep-label">À jour</span>
                  <span className="sv-rep-val">{stats.total_enfants - stats.total_en_retard}</span>
                </div>
                <div className="sv-rep-item">
                  <span className="sv-rep-dot dot-red"></span>
                  <span className="sv-rep-label">En retard</span>
                  <span className="sv-rep-val">{stats.total_en_retard}</span>
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* ── CONTENU ONGLET : AGENTS ────────────────────────────── */}
      {activeTab === 'agents' && (
        <section className="sv-section">
          <div className="sv-section-title">
            <i className="fa-solid fa-users"></i>
            Activité des agents vaccinateurs — Commune de {commune}
          </div>
          {activite_agents.length === 0 ? (
            <div className="sv-empty-state">
              <i className="fa-solid fa-user-slash"></i>
              <p>Aucun agent enregistré pour cette commune.</p>
            </div>
          ) : (
            <div className="sv-agents-table-wrap">
              <table className="sv-table">
                <thead>
                  <tr>
                    <th>Agent</th>
                    <th>Centre de santé</th>
                    <th>Enregistrements</th>
                    <th>Vaccinations</th>
                    <th>Activité</th>
                  </tr>
                </thead>
                <tbody>
                  {activite_agents.map((agent, i) => {
                    const maxVacc = Math.max(...activite_agents.map(a => a.nb_vaccinations), 1);
                    const pct = Math.round((agent.nb_vaccinations / maxVacc) * 100);
                    return (
                      <tr key={i}>
                        <td>
                          <div className="sv-agent-name-cell">
                            <div className="sv-avatar-xs">{getInitials(agent.nom)}</div>
                            <span>{agent.nom || '—'}</span>
                          </div>
                        </td>
                        <td>{agent.centre}</td>
                        <td className="sv-td-center">{agent.nb_enregistrements}</td>
                        <td className="sv-td-center">{agent.nb_vaccinations}</td>
                        <td>
                          <div className="sv-mini-bar-wrap">
                            <div className="sv-mini-bar" style={{ width: `${pct}%` }}></div>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {/* ── CONTENU ONGLET : STOCKS ────────────────────────────── */}
      {activeTab === 'stocks' && (
        <section className="sv-section">
          <div className="sv-section-title">
            <i className="fa-solid fa-boxes-stacked"></i>
            État des stocks de vaccins par centre
          </div>
          {stocks.length === 0 ? (
            <div className="sv-empty-state">
              <i className="fa-solid fa-box-open"></i>
              <p>Aucun centre de santé enregistré pour cette commune.</p>
            </div>
          ) : (
            <div className="sv-agents-table-wrap">
        <table className="sv-table">
          <thead>
            <tr>
              <th>Centre</th>
              <th>Vaccin</th>
              <th>Stock</th>
              <th>Statut</th>
            </tr>
          </thead>
          <tbody>
            {stocks.flatMap((centre, i) =>
              centre.stocks.map((s, j) => (
                <tr key={`${i}-${j}`}>
                  {j === 0 && (
                    <td rowSpan={centre.stocks.length} className="sv-td-centre">
                      <div className="sv-agent-name-cell">
                        <i className="fa-solid fa-hospital" style={{ color: 'var(--blue-500)' }}></i>
                        <span>{centre.centre}</span>
                      </div>
                    </td>
                  )}
                  <td>{s.vaccin}</td>
                  <td className="sv-td-center">{s.quantite} doses</td>
                  <td className="sv-td-center">
                    <span className={`sv-stock-qte ${s.alerte ? 'qte-alerte' : 'qte-ok'}`}>
                      {s.alerte
                        ? <><i className="fa-solid fa-triangle-exclamation"></i> Alerte</>
                        : <><i className="fa-solid fa-circle-check"></i> OK</>
                      }
                    </span>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
          )}
        </section>
      )}

      {/* ── CONTENU ONGLET : RDV ───────────────────────────────── */}
      {activeTab === 'rdv' && (
        <section className="sv-section">
          <div className="sv-section-title">
            <i className="fa-solid fa-calendar-days"></i>
            Rendez-vous vaccinaux — 7 prochains jours
          </div>
          {rdv_a_venir.length === 0 ? (
            <div className="sv-empty-state">
              <i className="fa-solid fa-calendar-xmark"></i>
              <p>Aucun rendez-vous programmé pour les 7 prochains jours.</p>
            </div>
          ) : (
            <div className="sv-rdv-list">
              {rdv_a_venir.map((rdv, i) => (
                <div key={i} className="sv-rdv-item">
                  <div className="sv-rdv-date-badge">
                    <span className="sv-rdv-day">{rdv.date.split('/')[0]}</span>
                    <span className="sv-rdv-month">
                      {['Jan','Fév','Mar','Avr','Mai','Jui','Jul','Aoû','Sep','Oct','Nov','Déc'][parseInt(rdv.date.split('/')[1]) - 1]}
                    </span>
                  </div>
                  <div className="sv-rdv-info">
                    <p className="sv-rdv-enfant">{rdv.enfant}</p>
                    <p className="sv-rdv-vaccin">{rdv.vaccin}</p>
                  </div>
                  <span className="sv-rdv-tag">Programmé</span>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* ── PIED DE PAGE ───────────────────────────────────────── */}
      <footer className="sv-footer">
        <p>© {new Date().getFullYear()} CarnetVax — Ministère de la Santé du Bénin</p>
        <p className="sv-footer-sub">Accès superviseur · Données restreintes à la commune de {commune}</p>
      </footer>

    </div>
  );
}

export default DashboardSuperviseur;
