import React, { useState, useEffect, useRef} from 'react';
import { useNavigate } from 'react-router-dom';
import './AgentDashboard.css';

export default function AgentDashboard() {
  // --- États du WebSocket (Temps réel Redis) ---
  const [enfantsEnregistres, setEnfantsEnregistres] = useState('Aucun');
  const [actesDuJour, setActesDuJour] = useState('Aucun');
  const [stocks, setStocks] = useState([]);
  const [fluxCentre, setFluxCentre] = useState([]);
  const [centre, setCentre] = useState("");
  const [isConnected, setIsConnected] = useState(false);
  const socketRef = useRef(null);
  const navigate=useNavigate()

  // --- États des Filtres de Recherche Simultanés ---
  const [searchFirstname, setSearchFirstname] = useState('');
  const [searchPhone, setSearchPhone] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);

  // --- États pour la gestion du scanner ---
  const [isScanning, setIsScanning] = useState(false);
  const [scanError, setScanError] = useState('');
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const animationFrameRef = useRef(null);

  // --- Calendrier National Statique PEV Bénin ---
  const calendrierPEV = [
    { age: "Naissance", vaccins: ["BCG", "VPO-0"], voie: "Intradermique", maladies: "Tuberculose, Poliomyélite" },
    { age: "6 Semaines", vaccins: ["Penta-1", "VPO-1", "PCV13-1"], voie: "Intramusculaire", maladies: "Diphthérie, Tétanos, Coqueluche" },
    { age: "10 Semaines", vaccins: ["Penta-2", "VPO-2"], voie: "Orale / IM", maladies: "Rappels de protection" },
    { age: "14 Semaines", vaccins: ["Penta-3", "VPO-3", "VPI"], voie: "Intramusculaire", maladies: "Finalisation doses initiales" },
    { age: "9 Mois", vaccins: ["ROR-1", "VAA"], voie: "Sous-cutanée", maladies: "Rougeole, Rubéole, Fièvre Jaune" }
  ];

  // ==========================================
  // 1. CONNEXION WEBSOCKET EN TEMPS RÉEL
  // ==========================================
  useEffect(() => {
    const token = localStorage.getItem('accessToken');
    if (socketRef.current && (socketRef.current.readyState === WebSocket.OPEN || socketRef.current.readyState === WebSocket.CONNECTING)) {
      return;
    }
    
    socketRef.current = new WebSocket(`ws://127.0.0.1:8000/ws/dashboard/?token=${token}`);

    socketRef.current.onopen = () => setIsConnected(true);
    socketRef.current.onmessage = (event) => {
      const data = JSON.parse(event.data);
      setEnfantsEnregistres(data.enfants_enregistres);
      setActesDuJour(data.actes_du_jour);
      setStocks(data.stocks);
      setFluxCentre(data.flux);
      setCentre(data.centre)
    };
    socketRef.current.onclose = () => setIsConnected(false);

    return () => {
      if (socketRef.current) {
        // On ne ferme que si le socket est bien ouvert
        if (socketRef.current.readyState === WebSocket.OPEN) {
          socketRef.current.close();
        }
        socketRef.current = null;
      }
    };
  }, []);

  // ==========================================
  // 2. RECHERCHE MULTI-CRITÈRES EN TEMPS RÉEL (SANS RECHARGEMENT)
  // ==========================================
  useEffect(() => {
    const delayDebounceFn = setTimeout(() => {
      if (!searchFirstname.trim() && !searchPhone.trim()) {
        setSearchResults([]);
        setIsSearching(false);
        return;
      }

      setIsSearching(true);
      const token = localStorage.getItem('accessToken');
      
      // Construction dynamique des query params (Prénom ET/OU Téléphone)
      const params = new URLSearchParams();
      if (searchFirstname.trim()) params.append('firstname', searchFirstname.trim());
      if (searchPhone.trim()) params.append('phone', searchPhone.trim());

      fetch(`http://127.0.0.1:8000/api/enfants/recherche/?${params.toString()}`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        }
      })
      .then((res) => {
        if (!res.ok) throw new Error('Erreur recherche');
        return res.json();
      })
      .then((data) => setSearchResults(data.enfants))
      .catch((err) => console.error("Erreur filtrage enfant:", err))
      .finally(() => setIsSearching(false));
    }, 300); // Debounce de 300ms pour économiser la base de données

    return () => clearTimeout(delayDebounceFn);
  }, [searchFirstname, searchPhone]);

  // ==========================================
  // 3. REDIRECTION VERS L'ESPACE VACCINAL DE L'ENFANT
  // ==========================================
  const redirigerVersEspaceVaccinal = (enfantId) => {
    // Remplacer par ta logique de navigation interne ou changement d'état applicatif global
    navigate(`/${enfantId}/`);
  };

  // --- Démarrer le Scanner ---
  const ouvrirScannerQR = async () => {
    setIsScanning(true);
    setScanError('');
    
    try {
      // Demande l'accès à la caméra de l'ordinateur
      const stream = await navigator.mediaDevices.getUserMedia({ 
        video: { facingMode: "environment" } // Priorise la caméra arrière sur tablette/mobile si existante
      });
      
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.setAttribute("playsinline", true); // Requis pour iOS
        videoRef.current.play();
        
        // Lance la boucle de détection
        animationFrameRef.current = requestAnimationFrame(tick);
      }
    } catch (err) {
      setScanError("Impossible d'accéder à la caméra. Vérifiez les permissions.");
    }
  };

  // --- Arrêter le Scanner ---
  const fermerScanner = () => {
    setIsScanning(false);
    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current);
    }
    if (videoRef.current && videoRef.current.srcObject) {
      const stream = videoRef.current.srcObject;
      const tracks = stream.getTracks();
      tracks.forEach(track => track.stop()); // Éteint physiquement la lumière de la caméra
    }
  };

  // --- Boucle d'analyse de l'image (Frame-by-Frame) ---
  const tick = () => {
    if (!videoRef.current || !canvasRef.current) return;

    if (videoRef.current.readyState === videoRef.current.HAVE_ENOUGH_DATA) {
      const canvas = canvasRef.current;
      const video = videoRef.current;
      const ctx = canvas.getContext('2d', { willReadFrequently: true });

      // Ajuste la taille du canvas à celle du flux vidéo
      canvas.height = video.videoHeight;
      canvas.width = video.videoWidth;

      // Dessine la frame vidéo actuelle dans le canvas masqué
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      
      // Récupère les données de pixels
      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      
      // Analyse les pixels avec jsQR
      const code = jsQR(imageData.data, imageData.width, imageData.height, {
        inversionAttempts: "dontInvert",
      });

      if (code) {
        // Le QR code est détecté !
        const rawData = code.data; // Exemple: "CARNETVAX_ENFANT_ID:14"
        
        if (rawData.startsWith("CARNETVAX_ENFANT_ID:")) {
          const enfantId = rawData.split(":")[1];
          
          fermerScanner();
          // Redirection fluide vers l'espace de l'enfant
          navigate("/enfantId/*");
          return; // Stop la boucle
        }
      }
    }
    
    // Continue l'analyse si aucun QR code valide n'est trouvé
    if (isScanning) {
      animationFrameRef.current = requestAnimationFrame(tick);
    }
  };

  const ouvrirFormulaireInscription = () => {
    navigate("/register_enfant");
  };

  return (
    <div className="agent-layout">
      
      {/* TOPBAR */}
      <header className="agent-topbar">
        <div className="topbar-brand">
          <i className="fa-solid fa-house-medical-flag"></i>
          <h2>CarnetVax-Benin <span>— Espace Agent</span></h2>
        </div>
        <div className="topbar-profile">
          <h4><i className="fa-solid fa-user-nurse"></i> Session Agent</h4>
          <span className="centre-badge">{centre}</span>
        </div>
      </header>

      {/* CONTENU PRINCIPAL SANS SCROLL GLOBAL */}
      <main className="agent-main-content">
        
        {/* BANDEAU DE RECHERCHE COMBINÉE (PRÉNOM ET TÉLÉPHONE) */}
        <div className="action-search-banner">
          <div className="search-input-wrapper">
            <i className="fa-solid fa-baby search-main-icon"></i>
            <input 
              type="text" 
              placeholder="Prénom de l'enfant..." 
              value={searchFirstname}
              onChange={(e) => setSearchFirstname(e.target.value)}
            />
          </div>
          <div className="search-divider"></div>
          <div className="search-input-wrapper">
            <i className="fa-solid fa-phone search-main-icon"></i>
            <input 
              type="text" 
              placeholder="Téléphone du parent (Ex: +229...)" 
              value={searchPhone}
              onChange={(e) => setSearchPhone(e.target.value)}
            />
          </div>
          <div className="banner-right-actions">
            <button type="button" className="banner-scan-btn" onClick={ouvrirScannerQR}>
              <i className="fa-solid fa-qrcode"></i> Scanner QR
            </button>
            <button type="button" className="banner-add-btn" onClick={ouvrirFormulaireInscription}>
              <i className="fa-solid fa-plus"></i> Nouvel Enfant
            </button>
          </div>
        </div>

        {/* COMPTEURS TEMPS RÉEL */}
        <section className="stats-grid">
          <div className="premium-stat-card">
            <div className="stat-details">
              <p>Mes actes du jour (Vaccination)</p>
              <h3 className={actesDuJour === 'Aucun' ? 'text-muted-none' : 'text-active-green'}>
                {actesDuJour}
              </h3>
            </div>
            <div className="stat-icon-box acts-box">
              <i className="fa-solid fa-syringe"></i>
            </div>
          </div>

          <div className="premium-stat-card">
            <div className="stat-details">
              <p>Enfants enregistrés aujourd'hui</p>
              <h3 className={enfantsEnregistres === 'Aucun' ? 'text-muted-none' : 'text-active-green'}>
                {enfantsEnregistres}
              </h3>
            </div>
            <div className="stat-icon-box rdv-box">
              <i className="fa-solid fa-children"></i>
            </div>
          </div>
        </section>

        {/* ESPACE DE TRAVAIL MODULAIRE SANS NAVIGATION CHANGER DE PAGE */}
        <div className="workspace-grid">
          
          {/* ZONE DE GAUCHE : ALTERNANCE DYNAMIQUE ENTRE RECHERCHE ET CALENDRIER PEV */}
          <div className="panel-container">
            {searchFirstname.trim() || searchPhone.trim() ? (
              <>
                <div className="panel-header-wrapper">
                  <i className="fa-solid fa-magnifying-glass-triggered text-active-blue"></i>
                  <h3>Résultats de la recherche en direct</h3>
                </div>
                <p className="panel-subtitle">Sélectionnez un enfant pour ouvrir son dossier vaccinal.</p>
                
                <div className="scrollable-body">
                  {isSearching ? (
                    <div className="searching-spinner-box">
                      <i className="fa-solid fa-circle-notch fa-spin"></i> Recherche des correspondances...
                    </div>
                  ) : searchResults.length === 0 ? (
                    <div className="no-results-box">
                      <i className="fa-solid fa-user-slash"></i> Aucun enfant ne correspond à ces critères dans la commune.
                    </div>
                  ) : (
                    <div className="search-results-list">
                      {searchResults.map((enfant) => (
                        <div 
                          key={enfant.id} 
                          className="enfant-result-card"
                          onClick={() => redirigerVersEspaceVaccinal(enfant.id)}
                        >
                          <div className="enfant-avatar-box">
                            <i className="fa-solid fa-child"></i>
                          </div>
                          <div className="enfant-info-details">
                            <h4>{enfant.firstname} {enfant.lastname}</h4>
                            <p>
                              <span><i className="fa-solid fa-cake-candles"></i> Né le : {enfant.date_naissance}</span>
                              <span><i className="fa-solid fa-phone"></i> Mère : {enfant.mere_phone || 'Non renseigné'}</span>
                              <span><i className="fa-solid fa-phone"></i> Père : {enfant.pere_phone || 'Non renseigné'}</span>
                            </p>
                          </div>
                          <button className="open-vaccin-space-btn">
                            Ouvrir Carnet <i className="fa-solid fa-chevron-right"></i>
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </>
            ) : (
              <>
                <div className="panel-header-wrapper">
                  <i className="fa-solid fa-table-list"></i>
                  <h3>Calendrier de Référence PEV Bénin</h3>
                </div>
                <p className="panel-subtitle">Plan officiel d'administration du Ministère de la Santé.</p>
                
                <div className="scrollable-body">
                  <div className="premium-table-wrapper">
                    <table className="premium-table">
                      <thead>
                        <tr>
                          <th>Âge Cible</th>
                          <th>Antigènes</th>
                          <th>Voie</th>
                          <th>Maladies Visées</th>
                        </tr>
                      </thead>
                      <tbody>
                        {calendrierPEV.map((row, index) => (
                          <tr key={index}>
                            <td className="age-bold">{row.age}</td>
                            <td>
                              {row.vaccins.map((v, i) => (
                                <span key={i} className="tag-vaccin">{v}</span>
                              ))}
                            </td>
                            <td className="table-italic">{row.voie}</td>
                            <td className="table-desc">{row.maladies}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </>
            )}
          </div>

          {/* COLONNE DROITE : FLUX CONVERSATIONNEL & SUIVI LOGISTIQUE */}
          <div className="right-workspace-column">
            
            {/* FLUX D'INSCRIPTION REDIS */}
            <div className="panel-container split-panel">
              <div className="panel-header-wrapper">
                <i className="fa-solid fa-bolt-lightning"></i>
                <h3>Flux d'Inscriptions & Événements</h3>
              </div>
              <p className="panel-subtitle">Mises à jour instantanées de la zone.</p>
              <div className="scrollable-body">
                <div className="clean-activity-list">
                  {fluxCentre.length === 0 ? (
                    <div className="empty-flux-message">Aucune activité enregistrée aujourd'hui.</div>
                  ) : (
                    fluxCentre.map((activity, idx) => (
                      <div key={idx} className="clean-activity-item user-registered-item">
                        <div className={`flux-avatar-icon ${activity.type === 'vaccination' ? 'is-vaccine-icon' : 'is-reg-icon'}`}>
                          <i className={activity.type === 'vaccination' ? 'fa-solid fa-syringe' : 'fa-solid fa-user-plus'}></i>
                        </div>
                        <div className="flux-body-content">
                          <p dangerouslySetInnerHTML={{ __html: activity.text }} />
                          <span className="time-badge">À {activity.time}</span>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>

            {/* SUIVI DES STOCKS SANS TABLEAU */}
            <div className="panel-container split-panel">
              <div className="panel-header-wrapper">
                <i className="fa-solid fa-cubes"></i>
                <h3>Statut Logistique des Vaccins</h3>
              </div>
              <p className="panel-subtitle">Niveaux critiques mis à jour automatiquement.</p>
              <div className="scrollable-body">
                <div className="premium-stock-grid">
                  {stocks.map((stock, idx) => (
                    <div key={idx} className={`premium-stock-card-item ${stock.critique ? 'is-critical-card' : 'is-stable-card'}`}>
                      <div className="stock-card-left">
                        <span className="stock-vaccin-title">{stock.vaccin}</span>
                        <span className="stock-indicator-text">
                          {stock.critique ? 'Critique' : '✓ Stable'}
                        </span>
                      </div>
                      <div className="stock-card-right">
                        <span className="stock-big-number">{stock.qte}</span>
                        <span className="stock-unit">flacons</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

          </div>

        </div>
{isScanning && (
        <div className="scanner-modal-overlay">
          <div className="scanner-modal-card">
            <div className="scanner-modal-header">
              <h3><i className="fa-solid fa-qrcode"></i> Alignez le QR Code</h3>
              <button type="button" className="close-scan-btn" onClick={fermerScanner}>&times;</button>
            </div>
            
            <div className="video-container-box">
              {scanError ? (
                <div className="scanner-error-message">
                  <i className="fa-solid fa-video-slash"></i>
                  <p>{scanError}</p>
                </div>
              ) : (
                <>
                  <video ref={videoRef} className="scanner-video-feed" />
                  {/* Le canvas reste masqué, il sert uniquement de tampon de calcul pour jsQR */}
                  <canvas ref={canvasRef} style={{ display: 'none' }} />
                  <div className="scanner-target-box">
                    <div className="laser-line"></div>
                  </div>
                </>
              )}
            </div>
            
            <p className="scanner-instruction">
              Présentez le QR Code imprimé sur le carnet face à la caméra pour être redirigé automatiquement.
            </p>
          </div>
        </div>
      )}
      </main>
    </div>
    
  );
}