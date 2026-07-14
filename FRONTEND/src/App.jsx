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
import ParentDashboard from './pages/ParentDashboard';
import DashboardSuperviseur from './pages/DashboardSuperviseur';
import HomePage from './pages/HomePage';
import ProtectedRoute from './pages/ProtectedRoute';


// 2. CONFIGURATION DES ROUTES PRINCIPALES
function App() {
  return (
   <AuthProvider>
    <Router>
      <div className="premium-container">
        <Routes>
          {/* Point d'entrée dynamique après scan : Tout passe par le conteneur intelligent */}
          <Route
  path="/:idChild/"
  element={
    <ProtectedRoute role="agent_vaccinateur">
      <ChildProfile />
    </ProtectedRoute>
  }
/>

<Route path="/" element={<HomePage />} />

<Route path="/role_selection_page" element={<RoleSelectionPage />} />

<Route path="/login/:role" element={<LoginPage />} />

<Route
  path="/dashboard_agent"
  element={
    <ProtectedRoute role="agent_vaccinateur">
      <AgentDashboard />
    </ProtectedRoute>
  }
/>

<Route
  path="/update-password"
  element={
    <ProtectedRoute roles={["agent_vaccinateur","superviseur"]}>
      <UpdatePasswordPage />
    </ProtectedRoute>
  }
/>

<Route
  path="/register_enfant"
  element={
    <ProtectedRoute role="agent_vaccinateur">
      <RegisterChild />
    </ProtectedRoute>
  }
/>

<Route
  path="/espace_parent"
  element={
    <ProtectedRoute role="parent">
      <ParentDashboard />
    </ProtectedRoute>
  }
/>

<Route
  path="/dashboard_superviseur"
  element={
    <ProtectedRoute role="superviseur">
      <DashboardSuperviseur />
    </ProtectedRoute>
  }
/>
        </Routes>
      </div>
    </Router>
   </AuthProvider>
    
  );
}

export default App;