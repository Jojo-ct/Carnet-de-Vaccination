import React, { useState, useContext } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { AuthContext } from '../AuthContext';
import './LoginPage.css';

export default function LoginPage() {
  const { role } = useParams();
  const navigate = useNavigate();
  const { login } = useContext(AuthContext);

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword]     = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError]           = useState('');
  const [loading, setLoading]       = useState(false);

  const [isOtpStep, setIsOtpStep]   = useState(false);
  const [otpCode, setOtpCode]       = useState('');
  const [otpSuccess, setOtpSuccess] = useState('');

  const isAgent       = role === 'agent_vaccinateur';
  const isSuperviseur = role === 'superviseur';
  const isParent      = role === 'parent';

  const config = isAgent ? {
    title:            'Agent Vaccinateur',
    pitch:            'Enregistrez les actes vaccinaux, gérez les dossiers patients et planifiez les séances de rattrapage.',
    icon:             'fa-solid fa-syringe',
    inputLabel:       'Numéro de matricule',
    inputPlaceholder: 'Entrez votre numéro matricule',
    inputType:        'text',
    colorKey:         'green',
  } : isSuperviseur ? {
    title:            'Superviseur',
    pitch:            'Pilotez les indicateurs de couverture vaccinale et encadrez les équipes de votre commune.',
    icon:             'fa-solid fa-chart-line',
    inputLabel:       'Numéro de matricule',
    inputPlaceholder: 'Entrez votre numéro matricule',
    inputType:        'text',
    colorKey:         'blue',
  } : {
    title:            'Espace Parent',
    pitch:            'Consultez le carnet vaccinal de vos enfants et recevez vos rappels par SMS.',
    icon:             'fa-solid fa-children',
    inputLabel:       'Numéro de téléphone',
    inputPlaceholder: 'Ex : +229 01 97 00 00 00',
    inputType:        'tel',
    colorKey:         'amber',
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setError(''); setOtpSuccess('');
    if (!identifier || (!isParent && !password)) {
      setError('Veuillez remplir tous les champs.');
      return;
    }
    setLoading(true);
    try {
      const response = await fetch('http://127.0.0.1:8000/api/login/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          [isParent ? 'telephone' : 'matricule']: identifier.trim(),
          ...(isParent ? {} : { password }),
          role,
        }),
      });
      const data = await response.json();
      if (!response.ok || data.error) throw new Error(data.error || 'Identifiants invalides.');
      if (isParent) {
        login(role, data.tokens);
        console.log(data.raw_otp);
        setIsOtpStep(true);
      } else {
        login(role, data.tokens);
        if (data.first_login) navigate('/update-password');
        else navigate(isAgent ? '/dashboard_agent' : '/dashboard_superviseur');
      }
    } catch (err) { setError(err.message); }
    finally { setLoading(false); }
  };

  const handleOtpVerify = async (e) => {
    e.preventDefault();
    setError(''); setOtpSuccess('');
    if (!otpCode) { setError('Veuillez saisir le code reçu.'); return; }
    setLoading(true);
    const tempToken = localStorage.getItem('restrictedToken');
    try {
      const response = await fetch('http://127.0.0.1:8000/api/verify-otp/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${tempToken}` },
        body: JSON.stringify({ otp: otpCode.trim() }),
      });
      const data = await response.json();
      if (data.error) { setError(data.error); return; }
      setOtpSuccess('Code vérifié avec succès !');
      setTimeout(() => {
        login(role, data.tokens);
        navigate('/espace_parent');
      }, 1000);
    } catch (err) { setError(err.message); }
    finally { setLoading(false); }
  };

  const handleResendOtp = async () => {
    setError(''); setOtpSuccess(''); setLoading(true);
    const tempToken = localStorage.getItem('restrictedToken');
    try {
      const response = await fetch('http://127.0.0.1:8000/api/generer-otp/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${tempToken}` },
      });
      const data = await response.json();
      if (data.error) throw new Error(data.error);
      console.log(data.otp);
      setOtpSuccess('Un nouveau code vous a été envoyé par SMS.');
    } catch (err) { setError(err.message); }
    finally { setLoading(false); }
  };

  return (
    <div className={`lp-page lp-page--${config.colorKey}`}>

      {/* ── PANNEAU GAUCHE ─────────────────────────────────── */}
      <div className="lp-panel">
        <div className="lp-panel-geo" aria-hidden="true">
          <div className="lp-geo-circle lp-geo-circle--1"></div>
          <div className="lp-geo-circle lp-geo-circle--2"></div>
          <div className="lp-geo-circle lp-geo-circle--3"></div>
          <div className="lp-geo-grid"></div>
        </div>

        <div className="lp-panel-content">
          <div className="lp-panel-brand">
            <div className="lp-brand-emblem">
              <i className="fa-solid fa-shield-halved"></i>
            </div>
            <div>
              <p className="lp-brand-name">CarnetVax</p>
              <p className="lp-brand-sub">République du Bénin</p>
            </div>
          </div>

          <div className="lp-panel-hero">
            <div className="lp-hero-icon">
              <i className={config.icon}></i>
            </div>
            <h1 className="lp-hero-title">{config.title}</h1>
            <p className="lp-hero-pitch">{config.pitch}</p>
          </div>

          <div className="lp-panel-tags">
            <span className="lp-tag"><i className="fa-solid fa-lock"></i> Accès sécurisé</span>
            <span className="lp-tag"><i className="fa-solid fa-circle-check"></i> PEV officiel</span>
          </div>

          <p className="lp-panel-footer">
            © {new Date().getFullYear()} Ministère de la Santé — Système National PEV
          </p>
        </div>
      </div>

      {/* ── PANNEAU DROIT ──────────────────────────────────── */}
      <div className="lp-form-side">
        <div className="lp-form-card">

          <button className="lp-back-btn" onClick={() => navigate('/role_selection_page')}>
            <i className="fa-solid fa-arrow-left"></i>
            <span>Changer de profil</span>
          </button>

          {/* ── ÉTAPE A : Connexion ── */}
          {!isOtpStep ? (
            <div className="lp-form-wrapper lp-anim-in">
              <div className="lp-form-header">
                <h2 className="lp-form-title">Connexion</h2>
                <p className="lp-form-sub">
                  {isParent
                    ? 'Renseignez votre numéro pour recevoir votre code de connexion.'
                    : 'Renseignez vos accès pour ouvrir votre session.'}
                </p>
              </div>

              {error && (
                <div className="lp-alert lp-alert--error">
                  <i className="fa-solid fa-triangle-exclamation"></i>
                  <span>{error}</span>
                </div>
              )}

              <form onSubmit={handleLogin} className="lp-form" noValidate>

                <div className="lp-field">
                  <label htmlFor="identifier" className="lp-label">
                    {config.inputLabel}
                  </label>
                  <div className="lp-input-wrap">
                    <input
                      id="identifier"
                      className="lp-input"
                      type={config.inputType}
                      placeholder={config.inputPlaceholder}
                      value={identifier}
                      onChange={(e) => setIdentifier(e.target.value)}
                      autoComplete="off"
                      disabled={loading}
                    />
                  </div>
                </div>

                {!isParent && (
                  <div className="lp-field">
                    <label htmlFor="password" className="lp-label">Mot de passe</label>
                    <div className="lp-input-wrap">
                      <input
                        id="password"
                        className="lp-input"
                        type={showPassword ? 'text' : 'password'}
                        placeholder="Entrez votre mot de passe"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        disabled={loading}
                      />
                      <button
                        type="button"
                        className="lp-eye-btn"
                        onClick={() => setShowPassword(v => !v)}
                        tabIndex={-1}
                        aria-label={showPassword ? 'Masquer' : 'Afficher'}
                      >
                        <i className={`fa-solid ${showPassword ? 'fa-eye-slash' : 'fa-eye'}`}></i>
                      </button>
                    </div>
                  </div>
                )}

                {isParent && (
                  <div className="lp-otp-hint">
                    <i className="fa-solid fa-comment-sms"></i>
                    Un code de vérification vous sera envoyé par SMS.
                  </div>
                )}

                <button
                  type="submit"
                  className={`lp-submit lp-submit--${config.colorKey}`}
                  disabled={loading}
                >
                  {loading
                    ? <><i className="fa-solid fa-spinner fa-spin"></i> Traitement…</>
                    : isParent
                      ? <><span>Recevoir mon code</span><i className="fa-solid fa-comment-sms"></i></>
                      : <><span>Se connecter</span><i className="fa-solid fa-right-to-bracket"></i></>
                  }
                </button>
              </form>
            </div>

          ) : (
            /* ── ÉTAPE B : OTP ── */
            <div className="lp-form-wrapper lp-anim-in">
              <div className="lp-otp-icon">
                <i className="fa-solid fa-comment-sms"></i>
              </div>
              <div className="lp-form-header">
                <h2 className="lp-form-title">Vérification SMS</h2>
                <p className="lp-form-sub">
                  Un code à 6 chiffres a été envoyé au numéro&nbsp;
                  <strong className="lp-phone-highlight">{identifier}</strong>.
                </p>
              </div>

              {error      && <div className="lp-alert lp-alert--error">  <i className="fa-solid fa-triangle-exclamation"></i><span>{error}</span></div>}
              {otpSuccess && <div className="lp-alert lp-alert--success"><i className="fa-solid fa-circle-check"></i><span>{otpSuccess}</span></div>}

              <form onSubmit={handleOtpVerify} className="lp-form" noValidate>
                <div className="lp-field">
                  <label htmlFor="otpCode" className="lp-label">Code de confirmation</label>
                  <input
                    id="otpCode"
                    className="lp-input lp-input--otp"
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    autoComplete="one-time-code"
                    placeholder="— — — — — —"
                    value={otpCode}
                    onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ''))}
                    disabled={loading}
                  />
                </div>

                <button type="submit" className="lp-submit lp-submit--amber" disabled={loading}>
                  {loading
                    ? <><i className="fa-solid fa-spinner fa-spin"></i> Vérification…</>
                    : <><span>Confirmer le code</span><i className="fa-solid fa-shield-check"></i></>
                  }
                </button>

                <div className="lp-resend">
                  <span>Vous n'avez pas reçu le SMS ?</span>
                  <button
                    type="button"
                    className="lp-resend-btn"
                    onClick={handleResendOtp}
                    disabled={loading}
                  >
                    Renvoyer un code
                  </button>
                </div>
              </form>
            </div>
          )}

        </div>
      </div>

    </div>
  );
}