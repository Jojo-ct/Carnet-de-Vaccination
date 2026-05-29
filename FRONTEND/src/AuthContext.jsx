import { createContext, useState, useEffect } from 'react';

export const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [authState, setAuthState] = useState({
    accessToken: localStorage.getItem('accessToken'), 
    refreshToken: localStorage.getItem('refreshToken'),
    restrictedToken: localStorage.getItem('restrictedToken'),
    userRole:localStorage.getItem('userRole')
  });


  // Fonction pour se connecter
  const login = (role,tokens) => {
    localStorage.setItem('accessToken', tokens.access ? tokens.access : null); 
    localStorage.setItem('refreshToken', tokens.refresh ? tokens.refresh : null); 
    localStorage.setItem('restrictedToken', tokens.restricted ? tokens.restricted : null);
    localStorage.setItem('userRole', role);// Sauvegarde pour le prochain refresh (F5)
    setAuthState({ accessToken: tokens.access ? tokens.access : null, refreshToken: tokens.refresh ? tokens.refresh : null, userRole : role, restrictedToken: tokens.restricted ? tokens.restricted : null });
  };
  // Fonction pour se déconnecter
  const logout = () => {
    localStorage.removeItem('accessToken');
    localStorage.removeItem('refreshToken');
    localStorage.removeItem('userRole');
    setAuthState({ accessToken: null, refreshToken: null, userRole:null });
  };

  return (
    <AuthContext.Provider value={{ ...authState, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};