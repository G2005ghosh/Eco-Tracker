import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/useAuth';
import { issueService } from '../services/issueService';
import { Bell } from 'lucide-react';

const Navbar = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const notifRef = useRef(null);

  useEffect(() => {
    if (user) {
      issueService.getNotifications().then(data => {
        setNotifications(data || []);
      }).catch(err => console.error("Failed to load notifications", err));
    }
  }, [user]);

  // Close dropdown if clicked outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (notifRef.current && !notifRef.current.contains(event.target)) {
        setShowNotifications(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleLogout = () => {
    logout();
    navigate('/login');
    setMenuOpen(false);
  };

  // Check if any notification was updated recently (e.g. within last 24 hours) for the red dot
  const hasRecentUpdates = notifications.some(n => {
    if (!n.updatedAt) return false;
    const diffHours = (new Date() - new Date(n.updatedAt)) / (1000 * 60 * 60);
    return diffHours < 24;
  });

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
        
        {/* Everything inside this block ONLY shows to logged-in users */}
        {user && (
          <>
            <Link to="/home" onClick={() => setMenuOpen(false)}>
              🗺️ Map Portal
            </Link>

            {/* 📋 Explicit Link to My Reports Page */}
            <Link to="/my-reports" onClick={() => setMenuOpen(false)}>
              📋 My Reports
            </Link>

            {/* 🏆 Community Leaderboard */}
            <Link to="/leaderboard" onClick={() => setMenuOpen(false)}>
              🏆 Leaderboard
            </Link>

            {/* Admin Dashboard Link (Only visible if user is an admin) */}
            {(user.role === 'admin' || user.isAdmin) && (
              <Link to="/admin" onClick={() => setMenuOpen(false)}>
                🛡️ Admin Dashboard
              </Link>
            )}

            <div className="nav-notifications" ref={notifRef} style={{ position: 'relative', display: 'flex', alignItems: 'center', cursor: 'pointer', margin: '0 10px' }}>
              <div onClick={() => setShowNotifications(!showNotifications)} style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                <Bell size={20} color="#334155" />
                {hasRecentUpdates && (
                  <span style={{ position: 'absolute', top: -2, right: -2, width: 8, height: 8, backgroundColor: 'red', borderRadius: '50%' }} />
                )}
              </div>
              
              {showNotifications && (
                <div style={{ position: 'absolute', top: '100%', right: 0, marginTop: '10px', width: '300px', backgroundColor: 'white', borderRadius: '8px', boxShadow: '0 10px 25px rgba(0,0,0,0.1)', zIndex: 1000, overflow: 'hidden', border: '1px solid #e2e8f0' }}>
                  <div style={{ padding: '12px 15px', backgroundColor: '#f8fafc', borderBottom: '1px solid #e2e8f0', fontWeight: '600', fontSize: '14px', color: '#334155' }}>
                    Notifications
                  </div>
                  <div style={{ maxHeight: '300px', overflowY: 'auto' }}>
                    {notifications.length > 0 ? notifications.map(n => (
                      <div key={n._id || n.id} style={{ padding: '12px 15px', borderBottom: '1px solid #f1f5f9', fontSize: '13px' }}>
                        <div style={{ fontWeight: '600', color: '#0f172a', marginBottom: '4px' }}>{n.title}</div>
                        <div style={{ color: '#64748b' }}>Status: <span style={{ fontWeight: 'bold' }}>{n.status}</span></div>
                        <div style={{ fontSize: '11px', color: '#94a3b8', marginTop: '4px' }}>
                          {new Date(n.updatedAt).toLocaleDateString()}
                        </div>
                      </div>
                    )) : (
                      <div style={{ padding: '15px', textAlign: 'center', color: '#94a3b8', fontSize: '13px' }}>No updates yet.</div>
                    )}
                  </div>
                </div>
              )}
            </div>

            <span className="nav-user-greeting">
              Hi, <strong>{user.name || 'Citizen'}</strong>
            </span>

            <button className="nav-logout-btn" onClick={handleLogout}>
              Logout
            </button>
          </>
        )}
      </div>
    </nav>
  );
};

export default Navbar;