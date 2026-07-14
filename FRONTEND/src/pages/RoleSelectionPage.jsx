import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import './RoleSelectionPage.css';

export default function RoleSelectionPage() {
  const navigate = useNavigate();
  const [hovered, setHovered] = useState(null);

  const roles = [
    {
      id: 'agent',
      title: 'Agent Vaccinateur',
      subtitle: 'Terrain & Clinique',
      description: 'Enregistrer les nouveau-nés, valider les actes de vaccination et planifier les séances de rattrapage.',
      icon: 'fa-solid fa-syringe',
      colorKey: 'green',
      targetRoute: '/login/agent_vaccinateur',
      features: [
        { label: 'Enregistrement des enfants', icon: 'fa-solid fa-baby' },
        { label: 'Actes de vaccination', icon: 'fa-solid fa-shield-virus' },
        { label: 'Planification de rattrapage', icon: 'fa-solid fa-calendar-plus' },
      ],
    },
    {
      id: 'superviseur',
      title: 'Superviseur',
      subtitle: 'Gestion par Commune',
      description: 'Piloter les indicateurs de couverture vaccinale, surveiller les stocks et encadrer les équipes.',
      icon: 'fa-solid fa-chart-line',
      colorKey: 'blue',
      targetRoute: '/login/superviseur',
      features: [
        { label: 'Taux de couverture', icon: 'fa-solid fa-chart-pie' },
        { label: 'État des stocks', icon: 'fa-solid fa-boxes-stacked' },
        { label: 'Activité des agents', icon: 'fa-solid fa-users' },
      ],
    },
    {
      id: 'parent',
      title: 'Espace Parent',
      subtitle: 'Suivi Familial',
      description: 'Consulter le carnet vaccinal de vos enfants, afficher le QR Code officiel et gérer vos rappels SMS.',
      icon: 'fa-solid fa-children',
      colorKey: 'amber',
      targetRoute: '/login/parent',
      features: [
        { label: 'Carnet vaccinal en ligne', icon: 'fa-solid fa-book-medical' },
        { label: 'QR Code officiel', icon: 'fa-solid fa-qrcode' },
        { label: 'Rappels par SMS', icon: 'fa-solid fa-bell' },
      ],
    },
  ];

  return (
    <div className="rs-page">

      <header className="rs-header">
        <div className="rs-logo">
          <div className="rs-logo-emblem">
            <i className="fa-solid fa-shield-halved"></i>
          </div>
          <div className="rs-logo-text">
            <span className="rs-logo-name">CarnetVax</span>
            <span className="rs-logo-tagline">Ministère de la Santé · République du Bénin</span>
          </div>
        </div>
        <div className="rs-header-badge">
          <i className="fa-solid fa-lock"></i>
          Accès sécurisé
        </div>
      </header>

      <main className="rs-main">
        <section className="rs-intro">
          <p className="rs-intro-eyebrow">Programme Élargi de Vaccination</p>
          <h1 className="rs-intro-title">Bienvenue sur CarnetVax</h1>
          <p className="rs-intro-sub">
            Sélectionnez votre profil pour accéder à votre espace personnalisé.
          </p>
        </section>

        <div className="rs-grid">
          {roles.map((role) => (
            <button
              key={role.id}
              className={`rs-card rs-card--${role.colorKey} ${hovered === role.id ? 'rs-card--active' : ''}`}
              onClick={() => navigate(role.targetRoute)}
              onMouseEnter={() => setHovered(role.id)}
              onMouseLeave={() => setHovered(null)}
              aria-label={`Accéder à l'espace ${role.title}`}
            >
              {/* En-tête colorée de la carte */}
              <div className="rs-card-header">
                <div className="rs-card-icon">
                  <i className={role.icon}></i>
                </div>
                <div className="rs-card-heading">
                  <span className="rs-card-eyebrow">{role.subtitle}</span>
                  <h2 className="rs-card-title">{role.title}</h2>
                </div>
              </div>

              {/* Corps blanc */}
              <div className="rs-card-body">
                <p className="rs-card-desc">{role.description}</p>

                <ul className="rs-card-features">
                  {role.features.map((f, i) => (
                    <li key={i} className="rs-card-feature">
                      <i className={f.icon} aria-hidden="true"></i>
                      <span>{f.label}</span>
                    </li>
                  ))}
                </ul>

                <div className="rs-card-action">
                  <span>Ouvrir la session</span>
                  <i className="fa-solid fa-arrow-right rs-card-arrow"></i>
                </div>
              </div>
            </button>
          ))}
        </div>
      </main>

      <footer className="rs-footer">
        <p>© {new Date().getFullYear()} CarnetVax — Programme Élargi de Vaccination (PEV)</p>
        <p className="rs-footer-sub">Données de santé protégées · Accès restreint aux agents habilités</p>
      </footer>

    </div>
  );
}



