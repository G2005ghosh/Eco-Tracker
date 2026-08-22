import React, { createContext, useContext, useState } from 'react';
import { flushSync } from 'react-dom';

export const AuthContext = createContext();

const API_BASE_URL = `${import.meta.env.VITE_API_URL}/auth`;

export const AuthProvider = ({ children }) => {
  // Read user from localStorage SYNCHRONOUSLY to avoid race conditions
  // where ProtectedRoute renders before the async useEffect sets user
  const [user, setUser] = useState(() => {
    const storedUser = localStorage.getItem('eco_tracker_user');
    if (storedUser) {
      try {
        return JSON.parse(storedUser);
      } catch (err) {
        console.error('Failed to parse stored user:', err);
        localStorage.removeItem('eco_tracker_user');
        localStorage.removeItem('token');
        return null;
      }
    }
    return null;
  });
  const [loading] = useState(false); // No async loading needed since we read synchronously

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

      localStorage.setItem('token', data.token);
      localStorage.setItem('eco_tracker_user', JSON.stringify(data.user));

      // flushSync forces React to commit this state update IMMEDIATELY
      // so that when navigate() fires right after, ProtectedRoute already sees the user
      flushSync(() => {
        setUser(data.user);
      });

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
    localStorage.removeItem('eco_tracker_user');
    localStorage.removeItem('token');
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
