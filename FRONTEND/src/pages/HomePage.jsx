import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import './HomePage.css';

export default function HomePage() {
  const navigate = useNavigate();
  const [scrolled, setScrolled] = useState(false);
  const [visibleSections, setVisibleSections] = useState(new Set());
  const sectionRefs = useRef([]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 60);
    window.addEventListener('scroll', onScroll);
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            setVisibleSections(prev => new Set([...prev, entry.target.dataset.section]));
          }
        });
      },
      { threshold: 0.15 }
    );
    sectionRefs.current.forEach(el => el && observer.observe(el));
    return () => observer.disconnect();
  }, []);

  const addRef = (index) => (el) => { sectionRefs.current[index] = el; };

  const maladies = [
  {
    nom: 'Tuberculose',
    vaccin: 'BCG',
    age: 'Naissance',
    desc: 'Infection bactérienne touchant principalement les poumons. Le BCG réduit les formes graves chez l\'enfant.'
  },
  {
    nom: 'Poliomyélite',
    vaccin: 'VPO / VPI',
    age: '6 sem. – 14 sem.',
    desc: 'Maladie paralysante pouvant entraîner des handicaps définitifs. Éradiquée en Afrique grâce à la vaccination.'
  },
  {
    nom: 'Diphtérie / Tétanos / Coqueluche',
    vaccin: 'Pentavalent',
    age: '6 – 14 sem.',
    desc: 'Trois maladies graves regroupées dans un seul vaccin combiné, protégeant aussi contre Hib et hépatite B.'
  },
  {
    nom: 'Rotavirus',
    vaccin: 'Rota',
    age: '6 – 10 sem.',
    desc: 'Principale cause de diarrhées sévères chez le nourrisson. Responsable de milliers de décès évitables chaque année.'
  },
  {
    nom: 'Infections à pneumocoque',
    vaccin: 'PCV13',
    age: '6 – 14 sem.',
    desc: 'Protège contre les infections graves causées par le pneumocoque, notamment les pneumonies, méningites et septicémies chez l’enfant.'
  },
  {
    nom: 'Rougeole / Rubéole',
    vaccin: 'VAR',
    age: '9 mois',
    desc: 'Protège contre la rougeole et la rubéole, deux maladies virales très contagieuses pouvant entraîner des complications graves chez l’enfant.'
  },
  {
    nom: 'Fièvre Jaune',
    vaccin: 'VAA',
    age: '9 mois',
    desc: 'Maladie virale hémorragique transmise par les moustiques. Endémique au Bénin, une seule dose protège à vie.'
  }
];

  const stats = [
    { valeur: '77',   unite: 'communes',   label: 'couvertes par le PEV au Bénin' },
    { valeur: '85%',   unite: 'objectif',   label: 'de couverture vaccinale visé' },
    { valeur: '12', unite: 'vaccins', label: 'du calendrier vaccinal de l’enfant' },
    { valeur: '0-5', unite: 'ans', label: 'période clé du suivi vaccinal de l’enfant' },
  ];

  const temoignages = [
    { nom: 'Aïcha Dossou', ville: 'Cotonou', texte: 'Grâce à CarnetVax, je reçois un SMS avant chaque vaccin de mes enfants. Je n\'oublie plus aucun rendez-vous.' },
    { nom: 'Rodrigue Ahoué', ville: 'Porto-Novo', texte: 'L\'agent de santé a scanné le QR Code de mon fils en deux secondes. C\'est beaucoup plus pratique que le carnet papier.' },
    { nom: 'Fatima Tchabi', ville: 'Parakou', texte: 'Je consulte le statut vaccinal de mes trois enfants depuis mon téléphone. Une vraie révolution pour notre famille.' },
  ];

  return (
    <div className="hp-root">

      {/* ══ NAVBAR ══════════════════════════════════════════════════ */}
      <nav className={`hp-nav ${scrolled ? 'hp-nav--scrolled' : ''}`}>
        <div className="hp-nav-inner">
          <div className="hp-nav-brand">
            <div className="hp-nav-emblem">
              <i className="fa-solid fa-shield-halved"></i>
            </div>
            <div>
              <span className="hp-nav-name">CarnetVax</span>
              <span className="hp-nav-sub">République du Bénin</span>
            </div>
          </div>
          <div className="hp-nav-links">
            <a href="#maladies" className="hp-nav-link">Les vaccins</a>
            <a href="#pev" className="hp-nav-link">Le PEV</a>
            <a href="#comment" className="hp-nav-link">Comment ça marche</a>
          </div>
          <button className="hp-nav-cta" onClick={() => navigate('/role_selection_page')}>
            Accéder à la plateforme
            <i className="fa-solid fa-arrow-right"></i>
          </button>
        </div>
      </nav>

      {/* ══ HÉRO ════════════════════════════════════════════════════ */}
      <section className="hp-hero">
        <div className="hp-hero-bg">
          <img
            src="https://images.unsplash.com/photo-1584515933487-779824d29309?w=1600&q=80"
            alt="Vaccination enfant"
            className="hp-hero-img"
          />
          <div className="hp-hero-overlay"></div>
        </div>

        <div className="hp-hero-content">
          <div className="hp-hero-badge">
            <i className="fa-solid fa-circle-check"></i>
            Programme Élargi de Vaccination — Bénin
          </div>
          <h1 className="hp-hero-title">
            Chaque vaccin,<br />
            <em>une vie protégée.</em>
          </h1>
          <p className="hp-hero-desc">
            CarnetVax digitalise le suivi vaccinal des enfants du Bénin.
            Recevez vos rappels par SMS, consultez le carnet en ligne
            et protégez vos enfants contre les maladies évitables.
          </p>
          <div className="hp-hero-actions">
            <button className="hp-btn-primary" onClick={() => navigate('/role_selection_page')}>
              <i className="fa-solid fa-user"></i>
              Accéder à mon espace
            </button>
            <a href="#pev" className="hp-btn-ghost">
              En savoir plus
              <i className="fa-solid fa-chevron-down"></i>
            </a>
          </div>
        </div>

        <div className="hp-hero-scroll-hint">
          <div className="hp-scroll-dot"></div>
        </div>
      </section>

      {/* ══ STATS ═══════════════════════════════════════════════════ */}
      <section
        className={`hp-stats hp-reveal ${visibleSections.has('stats') ? 'hp-visible' : ''}`}
        data-section="stats"
        ref={addRef(0)}
      >
        <div className="hp-stats-grid">
          {stats.map((s, i) => (
            <div key={i} className="hp-stat-item" style={{ animationDelay: `${i * 0.1}s` }}>
              <span className="hp-stat-value">{s.valeur}</span>
              <span className="hp-stat-unite">{s.unite}</span>
              <span className="hp-stat-label">{s.label}</span>
            </div>
          ))}
        </div>
      </section>

      {/* ══ SECTION PEV ══════════════════════════════════════════════ */}
      <section
        id="pev"
        className={`hp-section hp-section--cream hp-reveal ${visibleSections.has('pev') ? 'hp-visible' : ''}`}
        data-section="pev"
        ref={addRef(1)}
      >
        <div className="hp-section-inner hp-split">
          <div className="hp-split-text">
            <span className="hp-eyebrow">Le Programme</span>
            <h2 className="hp-section-title">
              Le PEV, pilier de la santé de l'enfant béninois
            </h2>
            <p className="hp-section-body">
              Créé dans les années 1970 sous l'égide de l'OMS, le Programme Élargi de Vaccination
              (PEV) garantit l'accès gratuit aux vaccins essentiels pour tous les enfants du Bénin,
              de la naissance jusqu'à 15 mois.
            </p>
            <p className="hp-section-body">
              Grâce à un réseau de centres de santé répartis sur l'ensemble des 77 communes,
              le PEV protège chaque année des milliers d'enfants contre des maladies graves,
              parfois mortelles ou invalidantes.
            </p>
            <div className="hp-highlight-box">
              <i className="fa-solid fa-star"></i>
              <p>Les vaccins du PEV sont <strong>entièrement gratuits</strong> pour tous les enfants béninois, dans tous les centres de santé publics.</p>
            </div>
          </div>
          <div className="hp-split-visual">
            <div className="hp-img-frame">
              <img
                src="https://images.unsplash.com/photo-1576091160550-2173dba999ef?w=800&q=80"
                alt="Centre de santé Bénin"
              />
              <div className="hp-img-caption">
                <i className="fa-solid fa-hospital"></i>
                Centre de santé — Bénin
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ══ MALADIES ═════════════════════════════════════════════════ */}
      <section
        id="maladies"
        className={`hp-section hp-reveal ${visibleSections.has('maladies') ? 'hp-visible' : ''}`}
        data-section="maladies"
        ref={addRef(2)}
      >
        <div className="hp-section-inner">
          <div className="hp-section-header">
            <span className="hp-eyebrow">Protection</span>
            <h2 className="hp-section-title hp-centered">
              Les maladies que la vaccination combat
            </h2>
            <p className="hp-section-intro">
              Chacun de ces vaccins du calendrier national évite des souffrances, des handicaps
              et des décès. La vaccination est l'acte préventif le plus efficace en médecine.
            </p>
          </div>

          <div className="hp-disease-grid">
            {maladies.map((m, i) => (
              <div
                key={i}
                className="hp-disease-card"
                style={{ animationDelay: `${(i % 4) * 0.08}s` }}
              >
                <div className="hp-disease-icon">{m.icone}</div>
                <div className="hp-disease-body">
                  <div className="hp-disease-top">
                    <h3 className="hp-disease-name">{m.nom}</h3>
                    <span className="hp-disease-tag">{m.vaccin}</span>
                  </div>
                  <p className="hp-disease-age">
                    <i className="fa-solid fa-clock"></i> {m.age}
                  </p>
                  <p className="hp-disease-desc">{m.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ══ COMMENT ÇA MARCHE ════════════════════════════════════════ */}
      <section
        id="comment"
        className={`hp-section hp-section--dark hp-reveal ${visibleSections.has('comment') ? 'hp-visible' : ''}`}
        data-section="comment"
        ref={addRef(3)}
      >
        <div className="hp-section-inner">
          <div className="hp-section-header">
            <span className="hp-eyebrow hp-eyebrow--light">La Plateforme</span>
            <h2 className="hp-section-title hp-centered hp-title--light">
              CarnetVax, comment ça marche ?
            </h2>
          </div>

          <div className="hp-steps">
            {[
              { num: '01', titre: 'Enregistrement à la naissance', desc: 'L\'agent de santé crée le dossier de l\'enfant dans le système dès sa naissance. Un QR Code unique est généré et apposé sur le carnet physique.', icon: 'fa-solid fa-baby' },
              { num: '02', titre: 'Suivi automatique du calendrier', desc: 'Le système suit automatiquement le calendrier vaccinal national. Les rendez-vous sont planifiés et les retards détectés en temps réel.', icon: 'fa-solid fa-calendar-check' },
              { num: '03', titre: 'Rappels SMS aux parents', desc: 'Une semaine avant et la veille de chaque rendez-vous, le parent reçoit un SMS sur son téléphone avec le détail du vaccin concerné.', icon: 'fa-solid fa-comment-sms' },
              { num: '04', titre: 'Consultation en ligne', desc: 'Depuis leur téléphone, les parents consultent l\'historique vaccinal, voient les retards éventuels et affichent le QR Code officiel.', icon: 'fa-solid fa-mobile-screen' },
            ].map((step, i) => (
              <div key={i} className="hp-step" style={{ animationDelay: `${i * 0.12}s` }}>
                <div className="hp-step-num">{step.num}</div>
                <div className="hp-step-icon"><i className={step.icon}></i></div>
                <h3 className="hp-step-title">{step.titre}</h3>
                <p className="hp-step-desc">{step.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ══ GALERIE ══════════════════════════════════════════════════ */}
      <section
        className={`hp-gallery hp-reveal ${visibleSections.has('gallery') ? 'hp-visible' : ''}`}
        data-section="gallery"
        ref={addRef(4)}
      >
        <img src="https://images.unsplash.com/photo-1631815588090-d4bfec5b1ccb?w=600&q=80" alt="Vaccination nourrisson" className="hp-gallery-img hp-gallery-img--tall" />
        <img src="https://images.unsplash.com/photo-1581093450021-4a7360e9a6b5?w=600&q=80" alt="Agent de santé" className="hp-gallery-img" />
        <img src="https://images.unsplash.com/photo-1559757148-5c350d0d3c56?w=600&q=80" alt="Mère et enfant" className="hp-gallery-img hp-gallery-img--wide" />
        <img src="https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?w=600&q=80" alt="Salle de vaccination" className="hp-gallery-img" />
      </section>

      {/* ══ TÉMOIGNAGES ══════════════════════════════════════════════ */}
      <section
        className={`hp-section hp-section--amber hp-reveal ${visibleSections.has('temoignages') ? 'hp-visible' : ''}`}
        data-section="temoignages"
        ref={addRef(5)}
      >
        <div className="hp-section-inner">
          <div className="hp-section-header">
            <span className="hp-eyebrow">Témoignages</span>
            <h2 className="hp-section-title hp-centered">Ce que disent les parents</h2>
          </div>
          <div className="hp-testimonials">
            {temoignages.map((t, i) => (
              <div key={i} className="hp-testimonial" style={{ animationDelay: `${i * 0.1}s` }}>
                <div className="hp-testimonial-quote">"</div>
                <p className="hp-testimonial-text">{t.texte}</p>
                <div className="hp-testimonial-author">
                  <div className="hp-testimonial-avatar">
                    {t.nom.split(' ').map(n => n[0]).join('')}
                  </div>
                  <div>
                    <span className="hp-testimonial-name">{t.nom}</span>
                    <span className="hp-testimonial-ville">{t.ville}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ══ CTA FINAL ════════════════════════════════════════════════ */}
      <section
        className={`hp-cta-section hp-reveal ${visibleSections.has('cta') ? 'hp-visible' : ''}`}
        data-section="cta"
        ref={addRef(6)}
      >
        <div className="hp-cta-bg">
          <img
            src="https://images.unsplash.com/photo-1515378791036-0648a3ef77b2?w=1600&q=80"
            alt="Enfant en bonne santé"
          />
          <div className="hp-cta-overlay"></div>
        </div>
        <div className="hp-cta-content">
          <h2 className="hp-cta-title">
            Protégez vos enfants.<br />Rejoignez le PEV numérique.
          </h2>
          <p className="hp-cta-sub">
            Accéder à votre espace parent et suivez le calendrier vaccinal de vos enfants depuis votre téléphone.
          </p>
          <button className="hp-btn-primary hp-btn-large" onClick={() => navigate('/role_selection_page')}>
            <i className="fa-solid fa-shield-halved"></i>
            Accéder à CarnetVax
          </button>
        </div>
      </section>

      {/* ══ FOOTER ═══════════════════════════════════════════════════ */}
      <footer className="hp-footer">
        <div className="hp-footer-inner">
          <div className="hp-footer-brand">
            <div className="hp-footer-emblem">
              <i className="fa-solid fa-shield-halved"></i>
            </div>
            <div>
              <span className="hp-footer-name">CarnetVax</span>
              <span className="hp-footer-sub">Ministère de la Santé — République du Bénin</span>
            </div>
          </div>
          <div className="hp-footer-links">
            <a href="#maladies">Les vaccins</a>
            <a href="#pev">Le PEV</a>
            <a href="#comment">Comment ça marche</a>
            <span className="hp-footer-divider">|</span>
            <button onClick={() => navigate('/role_selection_page')}>Connexion</button>
          </div>
          <p className="hp-footer-copy">
            © {new Date().getFullYear()} CarnetVax — Système National de Suivi Vaccinal du PEV
          </p>
        </div>
      </footer>

    </div>
  );
}
