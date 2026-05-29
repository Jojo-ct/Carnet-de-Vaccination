import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import './UpdatePasswordPage.css';

export default function UpdatePasswordPage() {
  const navigate = useNavigate();
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(true);
  
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  // Validations en temps réel
  const isLongEnough = newPassword.length >= 8;
  const passwordsMatch = newPassword === confirmPassword && confirmPassword !== '';

  const handleSubmit = async (e) => {
  e.preventDefault();
    if (!isLongEnough || !passwordsMatch) return;

    setLoading(true);
    setError('');

    try {
      const response = await fetch('http://127.0.0.1:8000/api/update-password/', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('restrictedToken')}`
        },
        body: JSON.stringify({ new_password: newPassword })
      });

      if (!response.ok) throw new Error("Échec de la mise à jour.");

      const data = await response.json();
      if (data.error){
        setError(data.error);
        return;
      }


      setSuccess(true);
      // Redirection après 2 secondes vers le tableau de bord correspondant au rôle
      setTimeout(() => {
        const role = localStorage.getItem('userRole');
        if (role === 'agent_vaccinateur') navigate('/dashboard_agent');
        else if (role === 'superviseur') navigate('/dashboard-superviseur');
        else navigate('/');
      }, 2000);

    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="update-pw-container">
      <div className="update-pw-card">
        
        <div className="update-pw-header">
          <div className="security-icon-circle">
            <i className="fa-solid fa-user-shield"></i>
          </div>
          <h2>Sécurisez votre compte</h2>
          <p>Pour votre première connexion, vous devez obligatoirement modifier le mot de passe provisoire.</p>
        </div>

        {error && (
          <div className="status-alert alert-error">
            <i className="fa-solid fa-triangle-exclamation"></i> {error}
          </div>
        )}

        {success && (
          <div className="status-alert alert-success">
            <i className="fa-solid fa-circle-check"></i> Mot de passe mis à jour ! Redirection...
          </div>
        )}

        <form onSubmit={handleSubmit} className="pw-form">
          
          <div className="pw-field-group">
            <label htmlFor="new-pw">Nouveau mot de passe</label>
            <div className="pw-input-wrapper">
              <i className="fa-solid fa-key prefix-icon"></i>
              <input
                id="new-pw"
                type={showPassword ? "text" : "password"}
                placeholder="Minimum 8 caractères"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                disabled={loading || success}
                required
              />
              <button 
                type="button" 
                className="toggle-visibility"
                onClick={() => setShowPassword(!showPassword)}
              >
                <i className={`fa-solid ${showPassword ? 'fa-eye-slash' : 'fa-eye'}`}></i>
              </button>
            </div>
            
            <div className="pw-hints">
              <div className={`hint-item ${isLongEnough ? 'valid' : ''}`}>
                <i className={`fa-solid ${isLongEnough ? 'fa-check' : 'fa-circle'}`}></i>
                Au moins 8 caractères
              </div>
            </div>
          </div>

          <div className="pw-field-group">
            <label htmlFor="confirm-pw">Confirmer le mot de passe</label>
            <div className="pw-input-wrapper">
              <i className="fa-solid fa-lock-open prefix-icon"></i>
              <input
                id="confirm-pw"
                type="password"
                placeholder="Répétez le mot de passe"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                disabled={loading || success}
                required
              />
            </div>
            
            {confirmPassword && (
               <div className="pw-hints">
                <div className={`hint-item ${passwordsMatch ? 'valid' : ''}`}>
                  <i className={`fa-solid ${passwordsMatch ? 'fa-check' : 'fa-circle'}`}></i>
                  Les mots de passe correspondent
                </div>
              </div>
            )}
          </div>

          <button 
            type="submit" 
            className="submit-pw-btn"
            disabled={loading || !isLongEnough || !passwordsMatch || success}
          >
            {loading ? (
              <i className="fa-solid fa-spinner fa-spin"></i>
            ) : (
              <>Mettre à jour et continuer <i className="fa-solid fa-arrow-right"></i></>
            )}
          </button>
        </form>

      </div>
    </div>
  );
}