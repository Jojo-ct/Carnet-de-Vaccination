import React from 'react';
import { useNavigate } from 'react-router-dom';
import './RoleSelectionPage.css'; // Importation de votre nouveau fichier CSS !

export default function RoleSelectionPage() {
  const navigate = useNavigate();

  const roles = [
    {
      id: 'agent',
      title: 'Agent Vaccinateur',
      description: 'Accéder au suivi des enfants, enregistrer les vaccinations en temps réel et planifier les séances de rattrapage.',
      icon: 'fa-solid fa-syringe',
      color: '#1a73e8',
      bgLight: '#e8f0fe',
      targetRoute: '/login/agent_vaccinateur'
    },
    {
      id: 'superviseur',
      title: 'Superviseur Centre / PEV',
      description: 'Piloter les indicateurs de couverture vaccinale du centre, suivre l\'état des stocks de vaccins et encadrer les équipes.',
      icon: 'fa-solid fa-chart-line',
      color: '#137333',
      bgLight: '#e6f4ea',
      targetRoute: '/login/superviseur'
    },
    {
      id: 'parent',
      title: 'Espace Parent',
      description: 'Suivre la situation vaccinale de vos enfants à distance, consulter l\'historique et gérer vos alertes de relance SMS.',
      icon: 'fa-solid fa-children',
      color: '#b06000',
      bgLight: '#fef7e0',
      targetRoute: '/login/parent'
    }
  ];

  return (
    <div className="role-selection-container">
      <div className="role-selection-wrapper">
        
        {/* En-tête de la plateforme */}
        <header className="role-selection-header">
          <div className="role-logo-container">
            <i className="fa-solid fa-shield-halved role-logo-icon"></i>
            <h1 className="role-logo-text">SinoVacc</h1>
          </div>
          <p className="role-selection-subtitle">
            Système National de Suivi et de Rappel Vaccinal du PEV
          </p>
        </header>

        {/* Grille des Rôles */}
        <main className="roles-grid">
          {roles.map((role) => (
            <div 
              key={role.id} 
              className="role-card"
              onClick={() => navigate(role.targetRoute)}
              // On garde ces deux écouteurs uniquement pour la couleur dynamique de la bordure
              onMouseEnter={(e) => e.currentTarget.style.borderColor = role.color}
              onMouseLeave={(e) => e.currentTarget.style.borderColor = '#e5e7eb'}
            >
              {/* Icône avec couleurs dynamiques injectées */}
              <div 
                className="role-icon-container" 
                style={{ backgroundColor: role.bgLight, color: role.color }}
              >
                <i className={role.icon}></i>
              </div>

              {/* Contenu textuel */}
              <div className="role-card-body">
                <h2 className="role-card-title">{role.title}</h2>
                <p className="role-card-description">{role.description}</p>
              </div>

              {/* Pied de la carte */}
              <div className="role-card-footer">
                <span className="role-action-text" style={{ color: role.color }}>
                  Ouvrir la session <i className="fa-solid fa-arrow-right"></i>
                </span>
              </div>
            </div>
          ))}
        </main>

        {/* Pied de page */}
        <footer className="role-selection-footer">
          <p>© 2026 Programme Élargi de Vaccination (PEV) - Tous droits réservés.</p>
        </footer>

      </div>
    </div>
  );
}