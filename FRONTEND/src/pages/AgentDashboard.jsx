import React, { useState, useEffect, useRef, useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import './AgentDashboard.css';
import { AuthContext } from '../AuthContext';
import jsQR from 'jsqr';

export default function AgentDashboard() {
  const navigate = useNavigate();
  const [enfantsEnregistres, setEnfantsEnregistres] = useState('—');
  const [actesDuJour, setActesDuJour] = useState('—');
  const [stocks, setStocks] = useState([]);
  const [fluxCentre, setFluxCentre] = useState([]);
  const [centre, setCentre] = useState('');
  const [agent, setAgent] = useState('');
  const [isConnected, setIsConnected] = useState(false);
  const socketRef = useRef(null);
  const { logout } = useContext(AuthContext);

  // ── États accès dossier ──────────────────────────────────────────
  // null = pas ouvert | 'choix' = modal choix méthode | 'scan' = scanner | 'recherche' = recherche
  const [modeAcces, setModeAcces] = useState(null);

  const [searchFirstname, setSearchFirstname] = useState('');
  const [searchPhone, setSearchPhone] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);

  const [isScanning, setIsScanning] = useState(false);
  const [scanError, setScanError] = useState('');
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const animationFrameRef = useRef(null);
  const isScanningRef = useRef(false);

  const calendrierPEV = [
    { age: "Naissance", vaccins: ["BCG"], voie: "Intradermique", maladies: "Tuberculose" },
    { age: "Naissance", vaccins: ["Polio 0"], voie: "Orale", maladies: "Poliomyélite" },
    { age: "6 semaines", vaccins: ["Penta 1"], voie: "Intramusculaire", maladies: "Diphtérie, Tétanos, Coqueluche, Hépatite B, Hib" },
    { age: "6 semaines", vaccins: ["Polio 1"], voie: "Orale", maladies: "Poliomyélite" },
    { age: "6 semaines", vaccins: ["PCV13 1"], voie: "Intramusculaire", maladies: "Pneumonie, Méningite, Septicémie (pneumocoque)" },
    { age: "10 semaines", vaccins: ["Penta 2"], voie: "Intramusculaire", maladies: "Diphtérie, Tétanos, Coqueluche, Hépatite B, Hib" },
    { age: "10 semaines", vaccins: ["Polio 2"], voie: "Orale", maladies: "Poliomyélite" },
    { age: "10 semaines", vaccins: ["PCV13 2"], voie: "Intramusculaire", maladies: "Pneumonie, Méningite, Septicémie (pneumocoque)" },
    { age: "14 semaines", vaccins: ["Penta 3"], voie: "Intramusculaire", maladies: "Diphtérie, Tétanos, Coqueluche, Hépatite B, Hib" },
    { age: "14 semaines", vaccins: ["Polio 3"], voie: "Orale", maladies: "Poliomyélite" },
    { age: "14 semaines", vaccins: ["PCV13 3"], voie: "Intramusculaire", maladies: "Pneumonie, Méningite, Septicémie (pneumocoque)" },
    { age: "14 semaines", vaccins: ["VPI"], voie: "Intramusculaire", maladies: "Poliomyélite" },
    { age: "9 mois", vaccins: ["VAR"], voie: "Sous-cutanée", maladies: "Rougeole" },
    { age: "9 mois", vaccins: ["VAA"], voie: "Sous-cutanée", maladies: "Fièvre jaune" },
  ];

  // ── 1. WEBSOCKET ─────────────────────────────────────────────────
  useEffect(() => {
    const token = localStorage.getItem('accessToken');
    if (socketRef.current &&
      (socketRef.current.readyState === WebSocket.OPEN ||
        socketRef.current.readyState === WebSocket.CONNECTING)) return;

    socketRef.current = new WebSocket(`ws://127.0.0.1:8000/ws/dashboard/?token=${token}`);
    socketRef.current.onopen = () => setIsConnected(true);
    socketRef.current.onmessage = (event) => {
      const data = JSON.parse(event.data);
      setEnfantsEnregistres(data.enfants_enregistres);
      setActesDuJour(data.actes_du_jour);
      setStocks(data.stocks);
      setFluxCentre(data.flux);
      setCentre(data.centre);
      setAgent(data.agent);
    };
    socketRef.current.onclose = () => setIsConnected(false);
    return () => {
      if (socketRef.current?.readyState === WebSocket.OPEN) socketRef.current.close();
      socketRef.current = null;
    };
  }, []);

  // ── 2. RECHERCHE ─────────────────────────────────────────────────
  useEffect(() => {
    const timer = setTimeout(() => {
      if (!searchFirstname.trim() && !searchPhone.trim()) {
        setSearchResults([]);
        setIsSearching(false);
        return;
      }
      setIsSearching(true);
      const token = localStorage.getItem('accessToken');
      const params = new URLSearchParams();
      if (searchFirstname.trim()) params.append('firstname', searchFirstname.trim());
      if (searchPhone.trim()) params.append('phone', searchPhone.trim());

      fetch(`http://127.0.0.1:8000/api/enfants/recherche/?${params.toString()}`, {
        headers: { 'Authorization': `Bearer ${token}` },
      })
        .then(r => { if (!r.ok) throw new Error(); return r.json(); })
        .then(d => setSearchResults(d.enfants))
        .catch(() => {})
        .finally(() => setIsSearching(false));
    }, 300);
    return () => clearTimeout(timer);
  }, [searchFirstname, searchPhone]);

  // ── 3. SCANNER ───────────────────────────────────────────────────
  const ouvrirScanner = async () => {
    setModeAcces('scan');
    setIsScanning(true);
    isScanningRef.current = true;
    setScanError('');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.setAttribute('playsinline', true);
        videoRef.current.play();
        animationFrameRef.current = requestAnimationFrame(tick);
      }
    } catch {
      setScanError("Impossible d'accéder à la caméra. Vérifiez les permissions.");
    }
  };

  const fermerScanner = () => {
    setIsScanning(false);
    isScanningRef.current = false;
    if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
    if (videoRef.current?.srcObject) {
      videoRef.current.srcObject.getTracks().forEach(t => t.stop());
    }
    setModeAcces(null);
  };

  const tick = () => {
    if (!videoRef.current || !canvasRef.current) return;
    if (videoRef.current.readyState === videoRef.current.HAVE_ENOUGH_DATA) {
      const canvas = canvasRef.current;
      const video = videoRef.current;
      canvas.height = video.videoHeight;
      canvas.width = video.videoWidth;
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const code = jsQR(imageData.data, imageData.width, imageData.height, { inversionAttempts: 'dontInvert' });
      if (code?.data?.startsWith('CARNETVAX_ENFANT_ID:')) {
        const enfantId = code.data.split(':')[1];
        fermerScanner();
        navigate(`/${enfantId}/`);
        return;
      }
    }
    if (isScanningRef.current) animationFrameRef.current = requestAnimationFrame(tick);
  };

  const fermerModal = () => {
    setModeAcces(null);
    setSearchFirstname('');
    setSearchPhone('');
    setSearchResults([]);
    if (isScanning) fermerScanner();
  };

  const getInitials = (name) => {
    if (!name) return 'AG';
    const p = name.trim().split(' ');
    return p.length >= 2 ? (p[0][0] + p[p.length - 1][0]).toUpperCase() : p[0].substring(0, 2).toUpperCase();
  };

  return (
    <div className="ag-layout">

      {/* ── EN-TÊTE ─────────────────────────────────────────────── */}
      <header className="ag-header">
        <div className="ag-header-brand">
          <div className="ag-logo-mark"><span>+</span></div>
          <div>
            <h1 className="ag-brand-name">CarnetVax</h1>
            <p className="ag-brand-role">Espace Agent Vaccinateur</p>
          </div>
        </div>
        <div className="ag-header-center">
          <div className={`ag-ws-dot ${isConnected ? 'connected' : 'disconnected'}`}></div>
          <span className="ag-ws-label">{isConnected ? 'Temps réel actif' : 'Reconnexion...'}</span>
        </div>
        <div className="ag-header-right">
          <div className="ag-centre-tag">
            <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
              <path d="M6 1C4.067 1 2.5 2.567 2.5 4.5C2.5 7.5 6 11 6 11C6 11 9.5 7.5 9.5 4.5C9.5 2.567 7.933 1 6 1ZM6 6C5.172 6 4.5 5.328 4.5 4.5C4.5 3.672 5.172 3 6 3C6.828 3 7.5 3.672 7.5 4.5C7.5 5.328 6.828 6 6 6Z" fill="currentColor"/>
            </svg>
            {centre || 'Centre de santé'}
          </div>
          <div className="ag-agent-avatar">{getInitials(agent)}</div>
          <button className="ag-logout-btn" onClick={() => { logout(); navigate('/role_selection_page'); }}>
            <i className="fa-solid fa-right-from-bracket"></i>
            <span>Déconnexion</span>
          </button>
        </div>
      </header>

      {/* ── BARRE D'ACTIONS ─────────────────────────────────────── */}
      <div className="ag-search-bar">
        <div className="ag-search-fields ag-search-fields--empty">
          <p className="ag-search-hint-text">
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
              <circle cx="6" cy="6" r="4" stroke="currentColor" strokeWidth="1.4" fill="none"/>
              <path d="M10 10L14 14" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"/>
            </svg>
            Accédez au dossier d'un enfant par scan ou recherche
          </p>
        </div>
        <div className="ag-search-actions">
          {/* Bouton principal accès dossier */}
          <button className="ag-btn-access" onClick={() => setModeAcces('choix')}>
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
              <path d="M8 1C5.24 1 3 3.24 3 6C3 8.76 5.24 11 8 11C10.76 11 13 8.76 13 6C13 3.24 10.76 1 8 1Z" stroke="currentColor" strokeWidth="1.4" fill="none"/>
              <path d="M1 15C1 12.239 4.134 10 8 10C11.866 10 15 12.239 15 15" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" fill="none"/>
            </svg>
            Accéder au dossier
          </button>
          <button className="ag-btn-new" onClick={() => navigate('/register_enfant')}>
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
              <path d="M8 3V13M3 8H13" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
            </svg>
            Nouvel enfant
          </button>
        </div>
      </div>

      {/* ── KPI ─────────────────────────────────────────────────── */}
      <div className="ag-kpi-row">
        <div className="ag-kpi">
          <div className="ag-kpi-icon ag-kpi-icon--syringe">
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
              <path d="M14.5 2L18 5.5L16.5 7L13 3.5L14.5 2Z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" fill="none"/>
              <path d="M13 3.5L4 12.5L3 17L7.5 16L16.5 7L13 3.5Z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" fill="none"/>
              <path d="M7 9L11 13" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
            </svg>
          </div>
          <div>
            <p className="ag-kpi-label">Actes du jour</p>
            <p className={`ag-kpi-value ${actesDuJour !== '—' ? 'ag-kpi-value--active' : ''}`}>{actesDuJour}</p>
          </div>
        </div>
        <div className="ag-kpi">
          <div className="ag-kpi-icon ag-kpi-icon--children">
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
              <circle cx="7" cy="5" r="3" stroke="currentColor" strokeWidth="1.5" fill="none"/>
              <circle cx="14" cy="6" r="2.5" stroke="currentColor" strokeWidth="1.5" fill="none"/>
              <path d="M1 17C1 13.686 3.686 11 7 11C10.314 11 13 13.686 13 17" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" fill="none"/>
              <path d="M15 13C17.21 13 19 14.79 19 17" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" fill="none"/>
            </svg>
          </div>
          <div>
            <p className="ag-kpi-label">Enfants enregistrés</p>
            <p className={`ag-kpi-value ${enfantsEnregistres !== '—' ? 'ag-kpi-value--active' : ''}`}>{enfantsEnregistres}</p>
          </div>
        </div>
        <div className="ag-kpi ag-kpi--status">
          <div className="ag-kpi-icon ag-kpi-icon--centre">
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
              <path d="M3 8H17V17H3V8Z" stroke="currentColor" strokeWidth="1.5" fill="none"/>
              <path d="M1 8L10 2L19 8" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" fill="none"/>
              <rect x="8" y="12" width="4" height="5" rx="0.5" stroke="currentColor" strokeWidth="1.5" fill="none"/>
            </svg>
          </div>
          <div>
            <p className="ag-kpi-label">Centre assigné</p>
            <p className="ag-kpi-value ag-kpi-value--centre">{centre || '—'}</p>
          </div>
        </div>
      </div>

      {/* ── ESPACE DE TRAVAIL ────────────────────────────────────── */}
      <div className="ag-workspace">
        <div className="ag-panel ag-panel--left">
          <div className="ag-panel-head">
            <div className="ag-panel-title-row">
              <span className="ag-panel-dot ag-panel-dot--calendar"></span>
              <h3>Calendrier vaccinal PEV — Bénin</h3>
            </div>
            <p className="ag-panel-sub">Référentiel officiel du Ministère de la Santé.</p>
          </div>
          <div className="ag-panel-body">
            <div className="ag-pev-table-wrap">
              <table className="ag-pev-table">
                <thead>
                  <tr>
                    <th>Âge</th>
                    <th>Vaccins</th>
                    <th>Voie</th>
                    <th>Maladies visées</th>
                  </tr>
                </thead>
                <tbody>
                  {calendrierPEV.map((row, i) => (
                    <tr key={i}>
                      <td className="ag-pev-age">{row.age}</td>
                      <td>
                        <div className="ag-vaccin-tags">
                          {row.vaccins.map((v, j) => (
                            <span key={j} className="ag-vaccin-tag">{v}</span>
                          ))}
                        </div>
                      </td>
                      <td className="ag-pev-voie">{row.voie}</td>
                      <td className="ag-pev-maladies">{row.maladies}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <div className="ag-right-col">
          <div className="ag-panel ag-panel--flux">
            <div className="ag-panel-head">
              <div className="ag-panel-title-row">
                <span className="ag-panel-dot ag-panel-dot--flux"></span>
                <h3>Flux d'activité</h3>
              </div>
              <p className="ag-panel-sub">Inscriptions et vaccinations du centre.</p>
            </div>
            <div className="ag-panel-body">
              {fluxCentre.length === 0 ? (
                <div className="ag-empty ag-empty--sm"><p>Aucune activité aujourd'hui.</p></div>
              ) : (
                <div className="ag-flux-list">
                  {fluxCentre.map((item, i) => (
                    <div key={i} className={`ag-flux-item ${item.type === 'vaccination' ? 'ag-flux-item--vacc' : 'ag-flux-item--reg'}`}>
                      <div className="ag-flux-dot">
                        {item.type === 'vaccination'
                          ? <svg width="12" height="12" viewBox="0 0 12 12" fill="none"><path d="M9 1L11 3L10 4L8 2L9 1Z" stroke="currentColor" strokeWidth="1" fill="none"/><path d="M8 2L3 7L2 10L5 9L10 4L8 2Z" stroke="currentColor" strokeWidth="1" fill="none"/></svg>
                          : <svg width="12" height="12" viewBox="0 0 12 12" fill="none"><circle cx="6" cy="4" r="2.5" stroke="currentColor" strokeWidth="1" fill="none"/><path d="M1 11C1 8.791 3.239 7 6 7C8.761 7 11 8.791 11 11" stroke="currentColor" strokeWidth="1" fill="none"/></svg>
                        }
                      </div>
                      <div className="ag-flux-content">
                        <p dangerouslySetInnerHTML={{ __html: item.text }} />
                        <span className="ag-flux-time">{item.time}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="ag-panel ag-panel--stocks">
            <div className="ag-panel-head">
              <div className="ag-panel-title-row">
                <span className="ag-panel-dot ag-panel-dot--stocks"></span>
                <h3>Stocks vaccins</h3>
              </div>
              <p className="ag-panel-sub">Niveaux actuels du centre.</p>
            </div>
            <div className="ag-panel-body">
              {stocks.length === 0 ? (
                <div className="ag-empty ag-empty--sm"><p>Aucun stock disponible.</p></div>
              ) : (
                <div className="ag-stocks-list">
                  {stocks.map((s, i) => (
                    <div key={i} className={`ag-stock-row ${s.critique ? 'ag-stock-row--crit' : ''}`}>
                      <div className="ag-stock-left">
                        <span className="ag-stock-name">{s.vaccin}</span>
                        <span className={`ag-stock-status ${s.critique ? 'ag-stock-status--crit' : 'ag-stock-status--ok'}`}>
                          {s.critique ? '⚠ Critique' : '✓ Stable'}
                        </span>
                      </div>
                      <div className="ag-stock-right">
                        <span className="ag-stock-num">{s.qte}</span>
                        <span className="ag-stock-unit">doses</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* ══════════════════════════════════════════════════════════ */}
      {/* MODAL CHOIX DE MÉTHODE                                    */}
      {/* ══════════════════════════════════════════════════════════ */}
      {modeAcces === 'choix' && (
        <div className="ag-modal-overlay" onClick={fermerModal}>
          <div className="ag-modal-card ag-modal-choix" onClick={e => e.stopPropagation()}>
            <div className="ag-modal-header">
              <h3>Accéder au dossier d'un enfant</h3>
              <button className="ag-scanner-close" onClick={fermerModal}>
                <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
                  <path d="M4 4L14 14M14 4L4 14" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
                </svg>
              </button>
            </div>
            <p className="ag-modal-subtitle">Choisissez la méthode d'identification</p>
            <div className="ag-choix-methods">
              {/* Scan QR */}
              <button className="ag-method-card" onClick={ouvrirScanner}>
                <div className="ag-method-icon ag-method-icon--scan">
                  <svg width="32" height="32" viewBox="0 0 32 32" fill="none">
                    <path d="M2 8V4C2 2.895 2.895 2 4 2H8M24 2H28C29.105 2 30 2.895 30 4V8M30 24V28C30 29.105 29.105 30 28 30H24M8 30H4C2.895 30 2 29.105 2 28V24" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
                    <rect x="8" y="8" width="6" height="6" rx="1" fill="currentColor"/>
                    <rect x="18" y="8" width="6" height="6" rx="1" fill="currentColor"/>
                    <rect x="8" y="18" width="6" height="6" rx="1" fill="currentColor"/>
                    <rect x="18" y="18" width="4" height="4" rx="1" fill="currentColor"/>
                  </svg>
                </div>
                <h4>Scanner le QR Code</h4>
                <p>Présentez le carnet physique face à la caméra</p>
              </button>

              {/* Recherche manuelle */}
              <button className="ag-method-card" onClick={() => setModeAcces('recherche')}>
                <div className="ag-method-icon ag-method-icon--search">
                  <svg width="32" height="32" viewBox="0 0 32 32" fill="none">
                    <circle cx="14" cy="14" r="9" stroke="currentColor" strokeWidth="2" fill="none"/>
                    <path d="M21 21L29 29" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"/>
                    <path d="M10 14H18M14 10V18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" opacity="0.5"/>
                  </svg>
                </div>
                <h4>Recherche manuelle</h4>
                <p>Recherchez par prénom ou numéro de téléphone</p>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════ */}
      {/* MODAL RECHERCHE                                            */}
      {/* ══════════════════════════════════════════════════════════ */}
      {modeAcces === 'recherche' && (
        <div className="ag-modal-overlay" onClick={fermerModal}>
          <div className="ag-modal-card ag-modal-recherche" onClick={e => e.stopPropagation()}>
            <div className="ag-modal-header">
              <button className="ag-btn-back" onClick={() => setModeAcces('choix')}>
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                  <path d="M10 3L5 8L10 13" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              </button>
              <h3>Recherche manuelle</h3>
              <button className="ag-scanner-close" onClick={fermerModal}>
                <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
                  <path d="M4 4L14 14M14 4L4 14" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
                </svg>
              </button>
            </div>

            <div className="ag-recherche-fields">
              <div className="ag-search-field">
                <svg className="ag-field-icon" width="16" height="16" viewBox="0 0 16 16" fill="none">
                  <path d="M8 1C5.24 1 3 3.24 3 6C3 8.76 5.24 11 8 11C10.76 11 13 8.76 13 6C13 3.24 10.76 1 8 1Z" stroke="currentColor" strokeWidth="1.4" fill="none"/>
                  <path d="M3 14L6 11" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" fill="none"/>
                </svg>
                <input
                  type="text"
                  placeholder="Prénom de l'enfant..."
                  value={searchFirstname}
                  onChange={e => setSearchFirstname(e.target.value)}
                  autoFocus
                />
              </div>
              <div className="ag-search-field">
                <svg className="ag-field-icon" width="16" height="16" viewBox="0 0 16 16" fill="none">
                  <rect x="3" y="1" width="10" height="14" rx="2" stroke="currentColor" strokeWidth="1.4" fill="none"/>
                  <circle cx="8" cy="12" r="1" fill="currentColor"/>
                </svg>
                <input
                  type="text"
                  placeholder="Numéro du parent (+229...)"
                  value={searchPhone}
                  onChange={e => setSearchPhone(e.target.value)}
                />
              </div>
            </div>

            <div className="ag-recherche-results">
              {isSearching ? (
                <div className="ag-searching">
                  <div className="ag-spinner"></div>
                  <span>Recherche en cours…</span>
                </div>
              ) : !searchFirstname.trim() && !searchPhone.trim() ? (
                <div className="ag-empty ag-empty--sm">
                  <p>Saisissez le prénom ou le numéro de téléphone pour rechercher.</p>
                </div>
              ) : searchResults.length === 0 ? (
                <div className="ag-empty ag-empty--sm">
                  <p>Aucun enfant trouvé pour ces critères.</p>
                </div>
              ) : (
                <div className="ag-results-list">
                  {searchResults.map(enfant => (
                    <div key={enfant.id} className="ag-result-card"
                      onClick={() => { fermerModal(); navigate(`/${enfant.id}/`); }}>
                      <div className="ag-result-avatar">
                        {enfant.firstname?.[0]?.toUpperCase() || '?'}
                      </div>
                      <div className="ag-result-info">
                        <h4>{enfant.firstname} {enfant.lastname}</h4>
                        <div className="ag-result-meta">
                          <span>Né le {enfant.date_naissance}</span>
                          {enfant.mere_phone && <span>Mère : {enfant.mere_phone}</span>}
                          {enfant.pere_phone && <span>Père : {enfant.pere_phone}</span>}
                        </div>
                      </div>
                      <div className="ag-result-arrow">
                        <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                          <path d="M4 8H12M9 5L12 8L9 11" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                        </svg>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════ */}
      {/* MODAL SCANNER QR                                          */}
      {/* ══════════════════════════════════════════════════════════ */}
      {modeAcces === 'scan' && (
        <div className="ag-scanner-overlay" onClick={fermerScanner}>
          <div className="ag-scanner-card" onClick={e => e.stopPropagation()}>
            <div className="ag-scanner-head">
              <button className="ag-btn-back" onClick={() => { fermerScanner(); setModeAcces('choix'); }}>
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                  <path d="M10 3L5 8L10 13" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              </button>
              <h3>Scanner le QR Code</h3>
              <button className="ag-scanner-close" onClick={fermerScanner}>
                <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
                  <path d="M4 4L14 14M14 4L4 14" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
                </svg>
              </button>
            </div>
            <div className="ag-scanner-viewport">
              {scanError ? (
                <div className="ag-scanner-error">
                  <svg width="40" height="40" viewBox="0 0 40 40" fill="none">
                    <path d="M20 10V22M20 28V30" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"/>
                    <path d="M20 4L36 32H4L20 4Z" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" fill="none"/>
                  </svg>
                  <p>{scanError}</p>
                </div>
              ) : (
                <>
                  <video ref={videoRef} className="ag-scanner-video" />
                  <canvas ref={canvasRef} style={{ display: 'none' }} />
                  <div className="ag-scanner-frame">
                    <span className="ag-frame-corner ag-frame-tl"></span>
                    <span className="ag-frame-corner ag-frame-tr"></span>
                    <span className="ag-frame-corner ag-frame-bl"></span>
                    <span className="ag-frame-corner ag-frame-br"></span>
                    <div className="ag-scanner-laser"></div>
                  </div>
                </>
              )}
            </div>
            <p className="ag-scanner-hint">Présentez le QR Code du carnet face à la caméra.</p>
          </div>
        </div>
      )}

    </div>
  );
}
