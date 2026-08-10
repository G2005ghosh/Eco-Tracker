import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/useAuth';

const Navbar = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/login');
    setMenuOpen(false);
  };

  return (
    <nav className="navbar">
      {/* Brand Logo */}
      <div className="nav-brand">
        <Link to="/" onClick={() => setMenuOpen(false)}>
          🌱 Eco-Tracker
        </Link>
      </div>

      <button
        type="button"
        className="navbar-toggle"
        aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
        aria-expanded={menuOpen}
        onClick={() => setMenuOpen(!menuOpen)}
      >
        <span />
        <span />
        <span />
      </button>

      {/* Navigation Links */}
      <div className={'nav-links' + (menuOpen ? ' is-open' : '')}>
        <Link to="/home" onClick={() => setMenuOpen(false)}>
          🗺️ Map Portal
        </Link>

        {user ? (
          <>
            {/* 📋 Explicit Link to My Reports Page */}
            <Link to="/my-reports" onClick={() => setMenuOpen(false)}>
              📋 My Reports
            </Link>

            {/* Admin Dashboard Link (Only visible if user is an admin) */}
            {(user.role === 'admin' || user.isAdmin) && (
              <Link to="/admin" onClick={() => setMenuOpen(false)}>
                🛡️ Admin Dashboard
              </Link>
            )}

            <span className="nav-user-greeting">
              Hi, <strong>{user.name || 'Citizen'}</strong>
            </span>

            <button className="nav-logout-btn" onClick={handleLogout}>
              Logout
            </button>
          </>
        ) : (
          <>
            <Link to="/login" onClick={() => setMenuOpen(false)}>
              Login
            </Link>
            <Link to="/register" className="nav-register-btn" onClick={() => setMenuOpen(false)}>
              Register
            </Link>
          </>
        )}
      </div>
    </nav>
  );
};

export default Navbar;
