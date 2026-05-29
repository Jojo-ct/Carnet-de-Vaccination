import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, useParams, useNavigate } from 'react-router-dom';
import ChildProfile from './pages/ChildProfile';
import VaccinateForm from './pages/VaccinateForm';
import ScheduleAppointment from './pages/ScheduleAppointment';
import RoleSelectionPage from './pages/RoleSelectionPage';
import LoginPage from './pages/LoginPage';
import AgentDashboard from './pages/AgentDashboard';
import UpdatePasswordPage from './pages/UpdatePasswordPage';
import './App.css';
import { AuthProvider } from './AuthContext'
import RegisterChild from './pages/RegisterChild';

// 1. COMPOSANT CONTENEUR INTÉLLIGENT (Gère le chargement des vraies données)
function ChildContainer() {
  const { idChild } = useParams(); // Récupère l'ID réel extrait du QR Code via l'URL
  const navigate = useNavigate();
  const [childData, setChildData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchRealData = async () => {
      try {
        setLoading(true);
        // Remplacer par l'URL réelle de votre API Bénin (ex: http://api.carnetvaccin.bj/children/)
        const response = await fetch(`http://127.0.0.1:8000/api/enfants/${idChild}/`);
        
        if (!response.ok) {
          throw new Error("Cet enfant n'existe pas ou le QR code est invalide.");
        }
        
        const data = await response.json();
        setChildData(data);
        setError(null);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    if (idChild) {
      fetchRealData();
    }
  }, [idChild]);

  // Écran de chargement Premium
  if (loading) {
    return (
      <div className="premium-loader">
        <i className="fa-solid fa-circle-notch fa-spin"></i>
        <p>Chargement du carnet vaccinal en cours...</p>
      </div>
    );
  }

  // Écran d'erreur (Si le QR code scanné n'est pas reconnu au Bénin)
  if (error) {
    return (
      <div className="premium-section-card error-card">
        <i className="fa-solid fa-triangle-exclamation text-danger" style={{fontSize: '2rem'}}></i>
        <h2>Erreur d'identification</h2>
        <p>{error}</p>
        <button onClick={() => navigate('/')} className="btn-action-primary" style={{marginTop: '15px'}}>
          Retour au Scanner QR
        </button>
      </div>
    );
  }

  // Si tout est OK, on distribue les données réelles aux sous-pages correspondantes
  return (
    <Routes>
      <Route path="/" element={<ChildProfile childData={childData} />} />
      <Route path="vaccinate" element={<VaccinateForm childData={childData} />} />
      <Route path="schedule" element={<ScheduleAppointment childData={childData} />} />
    </Routes>
  );
}

// 2. CONFIGURATION DES ROUTES PRINCIPALES
function App() {
  return (
   <AuthProvider>
    <Router>
      <div className="premium-container">
        <Routes>
          {/* Route par défaut : Redirige vers l'interface du Scanner QR global */}
          <Route path="/" element={
            <div className="premium-section-card" style={{textAlign: 'center', padding: '40px 20px'}}>
              <i className="fa-solid fa-qrcode" style={{fontSize: '4rem', color: 'var(--brand-color)', marginBottom: '20px'}}></i>
              <h2>Scanner un carnet</h2>
              <p style={{color: 'var(--text-muted)', marginTop: '8px'}}>Veuillez scanner le QR Code de la carte de l'enfant pour ouvrir son carnet.</p>
              {/* Ici viendra votre composant de caméra <QRCodeReader /> */}
            </div>
          } />

          {/* Point d'entrée dynamique après scan : Tout passe par le conteneur intelligent */}
          <Route path="/:idChild/*" element={<ChildContainer />} />
          <Route path="/role_selection_page" element={<RoleSelectionPage />} />
          <Route path="/login/:role" element={<LoginPage />} />
          <Route path="/dashboard_agent" element={<AgentDashboard />} />
          <Route path="/update-password" element={<UpdatePasswordPage />} />
          <Route path="/register_enfant" element={<RegisterChild />} />
        </Routes>
      </div>
    </Router>
   </AuthProvider>
    
  );
}

export default App;