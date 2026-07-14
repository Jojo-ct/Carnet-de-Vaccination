import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import './RegisterChild.css';

export default function RegisterChild() {
  const navigate = useNavigate();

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

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [qrCodeUrl, setQrCodeUrl] = useState('');
  const [createdEnfantId, setCreatedEnfantId] = useState(null);

  const communesBenin = [
  // Département de l'Alibori
  "Banikoara", "Gogounou", "Kandi", "Karimama", "Malanville", "Ségbana",

  // Département de l'Atacora
  "Boukoumbé", "Cobly", "Kérou", "Kouandé", "Matéri", "Natitingou",
  "Pehunco", "Tanguiéta", "Toukountouna",

  // Département de l'Atlantique
  "Abomey-Calavi", "Allada", "Kpomassè", "Ouidah", "So-Ava",
  "Toffo", "Tori-Bossito", "Zè",

  // Département du Borgou
  "Bembèrèkè", "Kalale", "N'Dali", "Nikki", "Parakou",
  "Pèrèrè", "Sinendé", "Tchaourou",

  // Département des Collines
  "Bantè", "Dassa-Zoumè", "Glazoué", "Ouèssè", "Savalou", "Savè",

  // Département du Couffo
  "Aplahoué", "Djakotomey", "Dogbo", "Klouékanmè", "Lalo", "Toviklin",

  // Département de la Donga
  "Bassila", "Copargo", "Djougou", "Ouaké",

  // Département du Littoral
  "Cotonou",

  // Département du Mono
  "Athiémé", "Bopa", "Comè", "Grand-Popo", "Houéyogbé", "Lokossa",

  // Département de l'Ouémé
  "Adjarra", "Adjohoun", "Aguégués", "Akpro-Missérété", "Avrankou",
  "Bonou", "Dangbo", "Porto-Novo", "Sèmè-Podji",

  // Département du Plateau
  "Adja-Ouèrè", "Ifangni", "Kétou", "Pobè", "Sakété",

  // Département du Zou
  "Abomey", "Agbangnizoun", "Bohicon", "Covè", "Djidja",
  "Ouinhi", "Za-Kpota", "Zangnanado", "Zogbodomè"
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
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
      body: JSON.stringify(formData)
    })
      .then(res => {return res.json(); })
      .then(data => {
        if (data.qrcode_url) { setQrCodeUrl(`http://127.0.0.1:8000${data.qrcode_url}`); setCreatedEnfantId(data.enfant_id); }
        if (data.error) setError(data.error);
      })
      .catch(err => setError(err.message))
      .finally(() => setLoading(false));
  };

  const imprimerQRCode = () => {
    const w = window.open('', '_blank');
    w.document.write(`
      <html><head><title>QR Code — CarnetVax</title>
      <style>body{display:flex;flex-direction:column;align-items:center;justify-content:center;height:100vh;font-family:sans-serif;margin:0}
      .box{border:2px dashed #1e6e42;padding:24px;border-radius:8px;text-align:center}
      img{width:220px;height:220px;margin:12px 0}h2{color:#0b3520;margin:0}p{color:#6b7f70;font-size:13px}</style>
      </head><body><div class="box"><h2>CarnetVax</h2>
      <p><strong>Enfant </strong>: ${formData.firstname} ${formData.lastname}</p>
      <p><strong>ID :</strong> ${createdEnfantId}</p>
      <img src="${qrCodeUrl}" id="qr"/>
      <p style="font-size:11px;color:#9eb5a2">À coller sur le carnet physique</p></div>
      <script>document.getElementById('qr').onload=function(){window.print();window.close()}<\/script>
      </body></html>`);
    w.document.close();
  };

  // Numéro d'étape actif (visuel uniquement, basé sur remplissage)
  const step1Done = formData.lastname && formData.date_naissance;
  const step2Done = formData.nom_papa && formData.nom_maman;
  const step3Done = formData.commune && formData.adresse;

  return (
    <div className="rc-layout">

      {/* ── EN-TÊTE ─────────────────────────────────────────────── */}
      <header className="rc-header">
        <div className="rc-header-brand">
          <div className="rc-logo-mark"><span>+</span></div>
          <div>
            <h1 className="rc-brand-name">CarnetVax</h1>
            <p className="rc-brand-role">Enregistrement civil — Nouveau-né</p>
          </div>
        </div>
        <button className="rc-back-btn" onClick={() => navigate('/dashboard_agent')}>
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
            <path d="M10 3L5 8L10 13" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
          Tableau de bord
        </button>
      </header>

      <div className="rc-body">

        {/* ── RAIL GAUCHE : INDICATEURS D'ÉTAPES ─────────────────── */}
        <aside className="rc-aside">
          <div className="rc-steps">
            <div className={`rc-step ${step1Done ? 'rc-step--done' : 'rc-step--active'}`}>
              <div className="rc-step-num">
                {step1Done
                  ? <svg width="14" height="14" viewBox="0 0 14 14" fill="none"><path d="M2 7L5.5 10.5L12 4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>
                  : '1'
                }
              </div>
              <div className="rc-step-info">
                <p className="rc-step-title">Identité</p>
                <p className="rc-step-desc">Prénom, nom, naissance, sexe</p>
              </div>
            </div>
            <div className="rc-step-connector"></div>
            <div className={`rc-step ${step2Done ? 'rc-step--done' : step1Done ? 'rc-step--active' : ''}`}>
              <div className="rc-step-num">
                {step2Done
                  ? <svg width="14" height="14" viewBox="0 0 14 14" fill="none"><path d="M2 7L5.5 10.5L12 4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>
                  : '2'
                }
              </div>
              <div className="rc-step-info">
                <p className="rc-step-title">Filiation</p>
                <p className="rc-step-desc">Parents, contacts</p>
              </div>
            </div>
            <div className="rc-step-connector"></div>
            <div className={`rc-step ${step3Done ? 'rc-step--done' : step2Done ? 'rc-step--active' : ''}`}>
              <div className="rc-step-num">
                {step3Done
                  ? <svg width="14" height="14" viewBox="0 0 14 14" fill="none"><path d="M2 7L5.5 10.5L12 4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>
                  : '3'
                }
              </div>
              <div className="rc-step-info">
                <p className="rc-step-title">Résidence</p>
                <p className="rc-step-desc">Commune, adresse</p>
              </div>
            </div>
          </div>

          <div className="rc-aside-note">
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
              <circle cx="8" cy="8" r="6.5" stroke="currentColor" strokeWidth="1.2"/>
              <path d="M8 7V11M8 5V5.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
            </svg>
            <p>Un QR Code unique sera généré et associé au carnet physique de l'enfant à la validation.</p>
          </div>
        </aside>

        {/* ── FORMULAIRE ──────────────────────────────────────────── */}
        <main className="rc-main">

          {error && (
            <div className="rc-error-banner">
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                <path d="M8 5V9M8 11V11.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
                <path d="M8 1.5L14.5 13H1.5L8 1.5Z" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" fill="none"/>
              </svg>
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="rc-form">

            {/* ── SECTION 1 : IDENTITÉ ────────────────────────────── */}
            <div className="rc-section">
              <div className="rc-section-head">
                <div className="rc-section-num">1</div>
                <div>
                  <h3>Identité de l'enfant</h3>
                  <p>État civil tel qu'il figurera sur le carnet vaccinal.</p>
                </div>
              </div>
              <div className="rc-grid rc-grid--2">
                <div className="rc-field">
                  <label>Prénom</label>
                  <input type="text" name="firstname" value={formData.firstname} onChange={handleChange} placeholder="Ex : Koffi" />
                </div>
                <div className="rc-field">
                  <label>Nom de famille <span className="rc-req">*</span></label>
                  <input type="text" name="lastname" required value={formData.lastname} onChange={handleChange} placeholder="Ex : Dossou" />
                </div>
                <div className="rc-field">
                  <label>Date de naissance <span className="rc-req">*</span></label>
                  <input type="date" name="date_naissance" required value={formData.date_naissance} onChange={handleChange} />
                </div>
                <div className="rc-field">
                  <label>Sexe <span className="rc-req">*</span></label>
                  <div className="rc-radio-group">
                    <label className={`rc-radio-opt ${formData.sexe === 'M' ? 'rc-radio-opt--active' : ''}`}>
                      <input type="radio" name="sexe" value="M" checked={formData.sexe === 'M'} onChange={handleChange} />
                      <span>Masculin</span>
                    </label>
                    <label className={`rc-radio-opt ${formData.sexe === 'F' ? 'rc-radio-opt--active' : ''}`}>
                      <input type="radio" name="sexe" value="F" checked={formData.sexe === 'F'} onChange={handleChange} />
                      <span>Féminin</span>
                    </label>
                  </div>
                </div>
              </div>
            </div>

            {/* ── SECTION 2 : FILIATION ────────────────────────────── */}
            <div className="rc-section">
              <div className="rc-section-head">
                <div className="rc-section-num">2</div>
                <div>
                  <h3>Filiation & contacts</h3>
                  <p>Coordonnées des responsables légaux de l'enfant.</p>
                </div>
              </div>

              <div className="rc-parent-cols">
                <div className="rc-parent-block rc-parent-block--mum">
                  <div className="rc-parent-label">
                    <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                      <circle cx="7" cy="4.5" r="2.5" stroke="currentColor" strokeWidth="1.2"/>
                      <path d="M1 13C1 10.239 3.686 8 7 8C10.314 8 13 10.239 13 13" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round"/>
                    </svg>
                    Mère
                  </div>
                  <div className="rc-grid rc-grid--1">
                    <div className="rc-field">
                      <label>Nom complet <span className="rc-req">*</span></label>
                      <input type="text" name="nom_maman" required value={formData.nom_maman} onChange={handleChange} placeholder="Prénom(s) et nom" />
                    </div>
                    <div className="rc-field">
                      <input type="text" name="phone_maman" value={formData.phone_maman} onChange={handleChange} placeholder="+229 01 97 00 00 00" />
                    </div>
                  </div>
                </div>

                <div className="rc-parent-block rc-parent-block--dad">
                  <div className="rc-parent-label">
                    <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                      <circle cx="7" cy="4.5" r="2.5" stroke="currentColor" strokeWidth="1.2"/>
                      <path d="M1 13C1 10.239 3.686 8 7 8C10.314 8 13 10.239 13 13" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round"/>
                    </svg>
                    Père
                  </div>
                  <div className="rc-grid rc-grid--1">
                    <div className="rc-field">
                      <label>Nom complet <span className="rc-req">*</span></label>
                      <input type="text" name="nom_papa" required value={formData.nom_papa} onChange={handleChange} placeholder="Prénom(s) et nom" />
                    </div>
                    <div className="rc-field">
                      <input type="text" name="phone_papa" value={formData.phone_papa} onChange={handleChange} placeholder="+229 01 95 00 00 00" />
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* ── SECTION 3 : RÉSIDENCE ────────────────────────────── */}
            <div className="rc-section">
              <div className="rc-section-head">
                <div className="rc-section-num">3</div>
                <div>
                  <h3>Résidence</h3>
                  <p>Localisation géographique de l'enfant pour le suivi territorial.</p>
                </div>
              </div>
              <div className="rc-grid rc-grid--1">
                <div className="rc-field">
                  <label>Commune de résidence <span className="rc-req">*</span></label>
                  <select name="commune" required value={formData.commune} onChange={handleChange}>
                    <option value="">— Sélectionner la commune —</option>
                    {communesBenin.map((c, i) => <option key={i} value={c}>{c}</option>)}
                  </select>
                </div>
                <div className="rc-field">
                  <label>Adresse précise <span className="rc-req">*</span></label>
                  <input type="text" name="adresse" required value={formData.adresse} onChange={handleChange} placeholder="Ex : Quartier Fidjrossè, rue 123..." />
                </div>
              </div>
            </div>

            {/* ── BOUTON SUBMIT ────────────────────────────────────── */}
            <div className="rc-submit-row">
              <button type="submit" className="rc-submit-btn" disabled={loading}>
                {loading ? (
                  <>
                    <div className="rc-btn-spinner"></div>
                    Enregistrement en cours…
                  </>
                ) : (
                  <>
                    <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
                      <rect x="2" y="2" width="6" height="6" rx="1" stroke="currentColor" strokeWidth="1.5"/>
                      <rect x="10" y="2" width="6" height="6" rx="1" stroke="currentColor" strokeWidth="1.5"/>
                      <rect x="2" y="10" width="6" height="6" rx="1" stroke="currentColor" strokeWidth="1.5"/>
                      <rect x="10" y="10" width="6" height="6" rx="1" stroke="currentColor" strokeWidth="1.5"/>
                    </svg>
                    Enregistrer & Générer le QR Code
                  </>
                )}
              </button>
            </div>

          </form>
        </main>
      </div>

   {/* ── MODAL SUCCÈS QR CODE ─────────────────────────────────── */}
{qrCodeUrl && (
  <div className="rc-modal-overlay" onClick={() => setQrCodeUrl(null)}>
    <div className="rc-modal-card" onClick={e => e.stopPropagation()}>

      <button
        className="rc-modal-close"
        onClick={() => setQrCodeUrl(null)}
        aria-label="Fermer"
      >
        <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
          <path d="M4 4L14 14M14 4L4 14" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
        </svg>
      </button>

      <div className="rc-modal-success-ring">
        <svg width="32" height="32" viewBox="0 0 32 32" fill="none">
          <path d="M6 16L12 22L26 8" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
      </div>

      <h3 className="rc-modal-title">Enfant enregistré</h3>
      <p className="rc-modal-sub">
        Le dossier de <strong>{formData.firstname} {formData.lastname}</strong> a été créé avec succès.
      </p>

      <div className="rc-qr-frame">
        <img src={qrCodeUrl} alt="QR Code généré" />
        <p className="rc-qr-hint">À apposer sur le carnet physique</p>
      </div>

      <div className="rc-modal-actions">
        <button className="rc-modal-btn rc-modal-btn--print" onClick={imprimerQRCode}>
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
            <rect x="3" y="1" width="10" height="6" rx="1" stroke="currentColor" strokeWidth="1.3" fill="none"/>
            <path d="M3 7H1V13H15V7H13" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" fill="none"/>
            <rect x="3" y="10" width="10" height="5" rx="1" stroke="currentColor" strokeWidth="1.3" fill="none"/>
            <circle cx="12.5" cy="9.5" r="1" fill="currentColor"/>
          </svg>
          Imprimer le QR Code
        </button>
        <button className="rc-modal-btn rc-modal-btn--open" onClick={() => navigate(`/${createdEnfantId}/`)}>
          Ouvrir le carnet
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
            <path d="M4 8H12M9 5L12 8L9 11" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </button>
      </div>

    </div>
  </div>
)}

    </div>
  );
}
