import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useContext } from 'react';
import { AuthContext } from '../AuthContext';
import './UpdatePasswordPage.css';

export default function UpdatePasswordPage() {
  const navigate = useNavigate();
  const { login } = useContext(AuthContext);

  const [newPassword, setNewPassword]       = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNew, setShowNew]               = useState(false);
  const [showConfirm, setShowConfirm]       = useState(false);
  const [loading, setLoading]               = useState(false);
  const [error, setError]                   = useState('');
  const [success, setSuccess]               = useState(false);

  const role = localStorage.getItem('userRole'); // 'agent_vaccinateur' | 'superviseur'

  const isAgent       = role === 'agent_vaccinateur';
  const isSuperviseur = role === 'superviseur';

  const config = isAgent ? {
    colorKey:  'green',
    label:     'Agent Vaccinateur',
    sublabel:  'Terrain & Clinique',
    icon:      'fa-solid fa-syringe',
    redirect:  '/dashboard_agent',
  } : isSuperviseur ? {
    colorKey:  'blue',
    label:     'Superviseur',
    sublabel:  'Gestion par Commune',
    icon:      'fa-solid fa-chart-line',
    redirect:  '/dashboard_superviseur',
  } : {
    colorKey:  'blue',
    label:     'Superviseur',
    sublabel:  'Gestion par Commune',
    icon:      'fa-solid fa-chart-line',
    redirect:  '/dashboard_superviseur',
  };

  // Règles de validation
  const rules = [
    { label: 'Au moins 8 caractères',          ok: newPassword.length >= 8 },
    { label: 'Au moins une lettre majuscule',  ok: /[A-Z]/.test(newPassword) },
    { label: 'Au moins un chiffre',            ok: /[0-9]/.test(newPassword) },
  ];
  const allRulesOk     = rules.every(r => r.ok);
  const passwordsMatch = newPassword === confirmPassword && confirmPassword !== '';
  const canSubmit      = allRulesOk && passwordsMatch && !loading && !success;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!canSubmit) return;
    setLoading(true);
    setError('');
    try {
      const response = await fetch('http://127.0.0.1:8000/api/update-password/', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('restrictedToken')}`,
        },
        body: JSON.stringify({ new_password: newPassword }),
      });
      const data = await response.json();
      if (!response.ok || data.error) throw new Error(data.error || 'Échec de la mise à jour.');
      login(role, data.tokens);
      setSuccess(true);
      setTimeout(() => navigate(config.redirect), 2000);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // Force du mot de passe (0-3)
  const strength = rules.filter(r => r.ok).length;
  const strengthLabels = ['', 'Faible', 'Moyen', 'Fort'];
  const strengthKeys   = ['', 'weak', 'medium', 'strong'];

  return (
    <div className={`up-page up-page--${config.colorKey}`}>

      {/* ── BANDE LATÉRALE ──────────────────────────────── */}
      <div className="up-side">
        <div className="up-side-geo" aria-hidden="true">
          <div className="up-geo-c up-geo-c--1"></div>
          <div className="up-geo-c up-geo-c--2"></div>
          <div className="up-geo-grid"></div>
        </div>

        <div className="up-side-content">
          <div className="up-side-brand">
            <div className="up-brand-emblem">
              <i className="fa-solid fa-shield-halved"></i>
            </div>
            <div>
              <p className="up-brand-name">CarnetVax</p>
              <p className="up-brand-sub">République du Bénin</p>
            </div>
          </div>

          <div className="up-side-hero">
            <div className="up-hero-role-icon">
              <i className={config.icon}></i>
            </div>
            <p className="up-hero-sublabel">{config.sublabel}</p>
            <h2 className="up-hero-label">{config.label}</h2>
            <p className="up-hero-pitch">
              Pour garantir la sécurité de votre compte, vous devez définir
              un mot de passe personnel lors de votre première connexion.
            </p>
          </div>

          <div className="up-side-tags">
            <span className="up-tag"><i className="fa-solid fa-lock"></i> Connexion chiffrée</span>
            <span className="up-tag"><i className="fa-solid fa-shield-check"></i> Données protégées</span>
          </div>

          <p className="up-side-footer">
            © {new Date().getFullYear()} Ministère de la Santé — PEV Bénin
          </p>
        </div>
      </div>

      {/* ── FORMULAIRE ──────────────────────────────────── */}
      <div className="up-form-side">
        <div className="up-form-card">

          {/* Badge rôle */}
          <div className={`up-role-badge up-role-badge--${config.colorKey}`}>
            <i className={config.icon}></i>
            <span>{config.label}</span>
          </div>

          <div className="up-form-header">
            <h1 className="up-form-title">Sécurisez votre compte</h1>
            <p className="up-form-sub">
              Choisissez un mot de passe fort pour remplacer le mot de passe provisoire attribué par l'administrateur.
            </p>
          </div>

          {error && (
            <div className="up-alert up-alert--error">
              <i className="fa-solid fa-triangle-exclamation"></i>
              <span>{error}</span>
            </div>
          )}

          {success && (
            <div className="up-alert up-alert--success">
              <i className="fa-solid fa-circle-check"></i>
              <span>Mot de passe mis à jour ! Redirection en cours…</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="up-form" noValidate>

            {/* Nouveau mot de passe */}
            <div className="up-field">
              <label htmlFor="new-pw" className="up-label">Nouveau mot de passe</label>
              <div className="up-input-wrap">
                <input
                  id="new-pw"
                  className="up-input"
                  type={showNew ? 'text' : 'password'}
                  placeholder="Minimum 8 caractères"
                  value={newPassword}
                  onChange={e => setNewPassword(e.target.value)}
                  disabled={loading || success}
                  autoComplete="new-password"
                />
                <button
                  type="button"
                  className="up-eye-btn"
                  onClick={() => setShowNew(v => !v)}
                  tabIndex={-1}
                >
                  <i className={`fa-solid ${showNew ? 'fa-eye-slash' : 'fa-eye'}`}></i>
                </button>
              </div>

              {/* Jauge de force */}
              {newPassword.length > 0 && (
                <div className="up-strength-wrap">
                  <div className="up-strength-bar">
                    {[1, 2, 3].map(i => (
                      <div
                        key={i}
                        className={`up-strength-seg ${strength >= i ? `up-strength--${strengthKeys[strength]}` : ''}`}
                      ></div>
                    ))}
                  </div>
                  {strength > 0 && (
                    <span className={`up-strength-label up-strength--${strengthKeys[strength]}`}>
                      {strengthLabels[strength]}
                    </span>
                  )}
                </div>
              )}

              {/* Règles */}
              <ul className="up-rules">
                {rules.map((r, i) => (
                  <li key={i} className={`up-rule ${r.ok ? 'up-rule--ok' : ''}`}>
                    <i className={`fa-solid ${r.ok ? 'fa-check' : 'fa-circle'}`}></i>
                    {r.label}
                  </li>
                ))}
              </ul>
            </div>

            {/* Confirmation */}
            <div className="up-field">
              <label htmlFor="confirm-pw" className="up-label">Confirmer le mot de passe</label>
              <div className="up-input-wrap">
                <input
                  id="confirm-pw"
                  className={`up-input ${confirmPassword && (passwordsMatch ? 'up-input--ok' : 'up-input--err')}`}
                  type={showConfirm ? 'text' : 'password'}
                  placeholder="Répétez le mot de passe"
                  value={confirmPassword}
                  onChange={e => setConfirmPassword(e.target.value)}
                  disabled={loading || success}
                  autoComplete="new-password"
                />
                <button
                  type="button"
                  className="up-eye-btn"
                  onClick={() => setShowConfirm(v => !v)}
                  tabIndex={-1}
                >
                  <i className={`fa-solid ${showConfirm ? 'fa-eye-slash' : 'fa-eye'}`}></i>
                </button>
              </div>
              {confirmPassword && (
                <p className={`up-match-hint ${passwordsMatch ? 'up-match--ok' : 'up-match--err'}`}>
                  <i className={`fa-solid ${passwordsMatch ? 'fa-check' : 'fa-xmark'}`}></i>
                  {passwordsMatch ? 'Les mots de passe correspondent' : 'Les mots de passe ne correspondent pas'}
                </p>
              )}
            </div>

            <button
              type="submit"
              className={`up-submit up-submit--${config.colorKey}`}
              disabled={!canSubmit}
            >
              {loading
                ? <><i className="fa-solid fa-spinner fa-spin"></i> Mise à jour…</>
                : <><span>Enregistrer et continuer</span><i className="fa-solid fa-arrow-right"></i></>
              }
            </button>

          </form>
        </div>
      </div>

    </div>
  );
}
