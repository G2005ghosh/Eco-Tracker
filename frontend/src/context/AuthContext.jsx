import React, { createContext, useContext, useState, useEffect } from 'react';

export const AuthContext = createContext();

const API_BASE_URL = `${import.meta.env.VITE_API_URL}/auth`;

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Load existing session from sessionStorage on initial load
  useEffect(() => {
    const storedUser = sessionStorage.getItem('eco_tracker_user');
    if (storedUser) {
      try {
        setUser(JSON.parse(storedUser));
      } catch (err) {
        console.error('Failed to parse stored user:', err);
        sessionStorage.removeItem('eco_tracker_user');
        sessionStorage.removeItem('token');
      }
    }
    setLoading(false);
  }, []);

  // --- REAL BACKEND LOGIN ---
  const login = async (email, password) => {
    try {
      const response = await fetch(`${API_BASE_URL}/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || data.message || 'Login failed');
      }

      sessionStorage.setItem('token', data.token);
      sessionStorage.setItem('eco_tracker_user', JSON.stringify(data.user));
      setUser(data.user);

      return data.user;
    } catch (err) {
      console.error('Login error:', err.message);
      throw err;
    }
  };

  // --- REAL BACKEND REGISTER (Does NOT auto-login now) ---
  const register = async (name, email, password, role = 'user') => {
    try {
      const response = await fetch(`${API_BASE_URL}/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, password, role })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Registration failed');
      }

      // Registration is successful, but we do NOT set user state or store tokens here,
      // ensuring the user must explicitly log in next.
      return data;
    } catch (err) {
      console.error('Registration error:', err.message);
      throw err;
    }
  };

  // --- LOGOUT ---
  const logout = () => {
    setUser(null);
    sessionStorage.removeItem('eco_tracker_user');
    sessionStorage.removeItem('token');
  };

  return (
    <AuthContext.Provider value={{ user, login, register, logout, loading }}>
      {!loading && children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
