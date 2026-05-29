import React, { useState,useContext} from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { AuthContext } from '../AuthContext';
import './LoginPage.css';

export default function LoginPage() {
  const { role } = useParams(); // 'agent_vaccinateur', 'superviseur' ou 'parent'
  const navigate = useNavigate();
  const {login}  = useContext(AuthContext);

  // États du formulaire
  const [identifier, setIdentifier] = useState(''); // Servira de matricule OU de téléphone
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // Détection du profil pour adapter l'affichage
  const isAgent = role === 'agent_vaccinateur';
  const isSuperviseur = role === 'superviseur';
  const isParent = role === 'parent';

  // Configuration visuelle dynamique
  let displayTitle = "Connexion";
  let displayIcon = "fa-solid fa-lock";
  let themeColor = "#1a73e8";
  let inputLabel = "Numéro de matricule";
  let inputPlaceholder = "Ex: PEV-2026-XYZ";
  let inputIcon = "fa-solid fa-id-card";
  let inputType = "text";

  if (isAgent) {
    displayTitle = "Espace Agent Vaccinateur";
    displayIcon = "fa-solid fa-syringe";
    themeColor = "#1a73e8"; // Bleu
  } else if (isSuperviseur) {
    displayTitle = "Espace Superviseur";
    displayIcon = "fa-solid fa-chart-line";
    themeColor = "#137333"; // Vert
  } else if (isParent) {
    displayTitle = "Espace Parent";
    displayIcon = "fa-solid fa-children";
    themeColor = "#b06000"; // Orange
    inputLabel = "Numéro de téléphone des parents";
    inputPlaceholder = "Ex: +229 97 00 00 00";
    inputIcon = "fa-solid fa-phone";
    inputType = "tel"; // Clavier numérique adapté sur mobile
  }

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');

    if (!identifier || !password) {
      setError("Veuillez remplir tous les champs.");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch(`http://127.0.0.1:8000/api/login/`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          // On envoie la bonne clé attendue par le backend selon le cas
          [isParent ? 'telephone' : 'matricule']: identifier.trim(),
          password: password,
          role: role 
        }),
      });

      if (!response.ok) {
        throw new Error("Erreur serveur. Réessayer plus tard.");

      }

      const data = await response.json();
      if (data.error){
        setError(data.error);
        return;
      }
      
      login(role,data.tokens)
      if (data.first_login){
        navigate('/update-password'); 
      }
      else{
        if (role === "agent_vaccinateur"){
          navigate("/dashboard_agent")
        }

      }
    

    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-container">
      <div className="login-card">
        
        <button className="back-portal-btn" onClick={() => navigate('/role_selection_page')}>
          <i className="fa-solid fa-arrow-left"></i> Retour au choix du rôle
        </button>

        <div className="login-header">
          <div className="login-role-badge" style={{ backgroundColor: themeColor + '15', color: themeColor }}>
            <i className={displayIcon}></i>
          </div>
          <h2>{displayTitle}</h2>
          <p>Veuillez renseigner vos identifiants pour accéder à votre espace de suivi.</p>
        </div>

        {error && (
          <div className="login-error-alert">
            <i className="fa-solid fa-triangle-exclamation"></i> {error}
          </div>
        )}

        <form onSubmit={handleLogin} className="login-form">
          
          {/* Ce champ change de visage selon le rôle (Matricule ou Téléphone) */}
          <div className="form-field">
            <label htmlFor="identifier">{inputLabel}</label>
            <div className="input-with-icon">
              <i className={inputIcon}></i>
              <input
                id="identifier"
                type={inputType}
                placeholder={inputPlaceholder}
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                disabled={loading}
              />
            </div>
          </div>

          <div className="form-field">
            <label htmlFor="password">Mot de passe</label>
            <div className="input-with-icon">
              <i className="fa-solid fa-lock"></i>
              <input
                id="password"
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={loading}
              />
            </div>
          </div>

          <button 
            type="submit" 
            className="login-submit-btn" 
            style={{ backgroundColor: themeColor }}
            disabled={loading}
          >
            {loading ? (
              <span><i className="fa-solid fa-spinner fa-spin"></i> Connexion...</span>
            ) : (
              <span>Se connecter <i className="fa-solid fa-right-to-bracket"></i></span>
            )}
          </button>
        </form>

      </div>
    </div>
  );
}