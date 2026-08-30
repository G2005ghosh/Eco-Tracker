import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/useAuth';
import { issueService } from '../services/issueService';
import { Bell, CheckCircle2, Clock, AlertTriangle, ChevronRight } from 'lucide-react';
import toast from 'react-hot-toast';

const Navbar = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [hasPushPermission, setHasPushPermission] = useState(
    typeof window !== 'undefined' && 'Notification' in window ? Notification.permission === 'granted' : false
  );
  const notifRef = useRef(null);
  const previousStatusMap = useRef({});

  // Poll for notifications every 25 seconds
  useEffect(() => {
    if (!user) return;

    const fetchNotifs = async () => {
      try {
        const data = await issueService.getNotifications();
        const list = Array.isArray(data) ? data : [];
        setNotifications(list);

        // Check if any report recently switched to Resolved
        list.forEach(item => {
          const id = item._id || item.id;
          const prevStatus = previousStatusMap.current[id];
          if (prevStatus && prevStatus !== 'Resolved' && item.status === 'Resolved') {
            toast.success(`🎉 Report Resolved: "${item.title}" has been marked complete!`, { duration: 6000 });
            if ('Notification' in window && Notification.permission === 'granted') {
              new Notification('🎉 EcoTracker: Report Resolved!', {
                body: `Your community report "${item.title}" has been marked RESOLVED by municipal staff.`,
                icon: '/favicon.ico'
              });
            }
          }
          previousStatusMap.current[id] = item.status;
        });
      } catch (err) {
        console.error('Failed to load notifications:', err);
      }
    };

    fetchNotifs();
    const interval = setInterval(fetchNotifs, 25000);
    return () => clearInterval(interval);
  }, [user]);

  // Request browser notification permission
  const handleEnablePush = async () => {
    if (!('Notification' in window)) {
      toast.error('Browser push notifications are not supported on this device.');
      return;
    }

    try {
      const permission = await Notification.requestPermission();
      if (permission === 'granted') {
        setHasPushPermission(true);
        toast.success('🔔 Browser alerts enabled! You will be notified when reports are resolved.');
        new Notification('🌱 EcoTracker Live Notifications Active', {
          body: 'You will receive instant alerts when your environmental reports are updated or resolved.',
          icon: '/favicon.ico'
        });
      } else {
        toast('Push permission not granted. Status updates will still appear in this menu.', { icon: 'ℹ️' });
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Close dropdown if clicked outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (notifRef.current && !notifRef.current.contains(event.target)) {
        setShowNotifications(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleLogout = () => {
    logout();
    navigate('/login');
    setMenuOpen(false);
  };

  // Calculate unread/recent updates (within last 48 hours)
  const recentUpdates = notifications.filter(n => {
    if (!n.updatedAt) return false;
    const diffHours = (new Date() - new Date(n.updatedAt)) / (1000 * 60 * 60);
    return diffHours < 48;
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
        {user && (
          <>
            <Link to="/home" onClick={() => setMenuOpen(false)}>
              🗺️ Map Portal
            </Link>

            <Link to="/my-reports" onClick={() => setMenuOpen(false)}>
              📋 My Reports
            </Link>

            <Link to="/leaderboard" onClick={() => setMenuOpen(false)}>
              🏆 Leaderboard
            </Link>

            {(user.role === 'admin' || user.isAdmin) && (
              <Link to="/admin" onClick={() => setMenuOpen(false)}>
                🛡️ Admin Dashboard
              </Link>
            )}

            {/* Notification Bell Dropdown */}
            <div className="nav-notifications" ref={notifRef} style={{ position: 'relative', display: 'flex', alignItems: 'center', margin: '0 8px' }}>
              <button
                type="button"
                onClick={() => setShowNotifications(!showNotifications)}
                title="Notifications & Updates"
                style={{
                  background: showNotifications ? '#e0f2fe' : 'transparent',
                  border: 'none',
                  borderRadius: '50%',
                  padding: '8px',
                  cursor: 'pointer',
                  position: 'relative',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  transition: 'background 0.2s'
                }}
              >
                <Bell size={20} color="#334155" />
                {recentUpdates.length > 0 && (
                  <span style={{
                    position: 'absolute',
                    top: '2px',
                    right: '2px',
                    minWidth: '18px',
                    height: '18px',
                    backgroundColor: '#dc2626',
                    color: '#fff',
                    borderRadius: '10px',
                    fontSize: '11px',
                    fontWeight: 'bold',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    padding: '0 4px',
                    border: '2px solid #fff'
                  }}>
                    {recentUpdates.length > 9 ? '9+' : recentUpdates.length}
                  </span>
                )}
              </button>

              {showNotifications && (
                <div style={{
                  position: 'absolute',
                  top: '115%',
                  right: 0,
                  width: '340px',
                  maxWidth: '90vw',
                  backgroundColor: '#ffffff',
                  borderRadius: '12px',
                  boxShadow: '0 12px 30px rgba(0,0,0,0.15)',
                  zIndex: 2000,
                  overflow: 'hidden',
                  border: '1px solid #e2e8f0',
                  animation: 'fadeIn 0.15s ease-out'
                }}>
                  {/* Header */}
                  <div style={{
                    padding: '14px 16px',
                    backgroundColor: '#f8fafc',
                    borderBottom: '1px solid #e2e8f0',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center'
                  }}>
                    <div style={{ fontWeight: '700', fontSize: '14px', color: '#0f172a', display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <Bell size={16} color="#0284c7" /> Notifications ({notifications.length})
                    </div>
                    {!hasPushPermission && typeof window !== 'undefined' && 'Notification' in window && (
                      <button
                        type="button"
                        onClick={handleEnablePush}
                        style={{
                          background: '#ecfdf5',
                          color: '#059669',
                          border: '1px solid #a7f3d0',
                          borderRadius: '6px',
                          padding: '3px 8px',
                          fontSize: '11px',
                          fontWeight: '600',
                          cursor: 'pointer'
                        }}
                      >
                        🔔 Enable Push
                      </button>
                    )}
                  </div>

                  {/* List */}
                  <div style={{ maxHeight: '340px', overflowY: 'auto' }}>
                    {notifications.length > 0 ? (
                      notifications.map(n => {
                        const isResolved = (n.status || '').toLowerCase() === 'resolved';
                        const isInProgress = (n.status || '').toLowerCase() === 'in progress';
                        const history = n.statusHistory || [];
                        const lastMsg = history.length > 0 ? history[history.length - 1].message : null;

                        return (
                          <div
                            key={n._id || n.id}
                            onClick={() => {
                              setShowNotifications(false);
                              navigate('/my-reports');
                            }}
                            style={{
                              padding: '12px 16px',
                              borderBottom: '1px solid #f1f5f9',
                              cursor: 'pointer',
                              transition: 'background 0.15s',
                              backgroundColor: isResolved ? '#f0fdf4' : '#fff'
                            }}
                            onMouseEnter={e => e.currentTarget.style.backgroundColor = isResolved ? '#dcfce7' : '#f8fafc'}
                            onMouseLeave={e => e.currentTarget.style.backgroundColor = isResolved ? '#f0fdf4' : '#fff'}
                          >
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '8px' }}>
                              <div style={{ fontWeight: '600', fontSize: '13px', color: '#1e293b', flex: 1 }}>
                                {n.title}
                              </div>
                              <span style={{
                                padding: '2px 8px',
                                borderRadius: '12px',
                                fontSize: '11px',
                                fontWeight: '700',
                                whiteSpace: 'nowrap',
                                backgroundColor: isResolved ? '#dcfce7' : isInProgress ? '#e0f2fe' : '#fef3c7',
                                color: isResolved ? '#15803d' : isInProgress ? '#0369a1' : '#b45309'
                              }}>
                                {isResolved ? '✅ Resolved' : isInProgress ? '🚚 In Progress' : '⏳ Pending'}
                              </span>
                            </div>

                            {lastMsg && (
                              <p style={{ margin: '4px 0 0', fontSize: '12px', color: '#475569', lineHeight: '1.4' }}>
                                {lastMsg}
                              </p>
                            )}

                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '6px', fontSize: '11px', color: '#94a3b8' }}>
                              <span>{n.updatedAt ? new Date(n.updatedAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : 'Recent'}</span>
                              <span style={{ color: '#0284c7', display: 'flex', alignItems: 'center', gap: '2px' }}>View Report <ChevronRight size={12} /></span>
                            </div>
                          </div>
                        );
                      })
                    ) : (
                      <div style={{ padding: '32px 16px', textAlign: 'center', color: '#94a3b8', fontSize: '13px' }}>
                        <div style={{ fontSize: '24px', marginBottom: '6px' }}>📭</div>
                        No notifications yet. You will be notified here when reports are updated or resolved!
                      </div>
                    )}
                  </div>

                  {/* Footer */}
                  <div style={{ padding: '10px', backgroundColor: '#f8fafc', borderTop: '1px solid #e2e8f0', textAlign: 'center' }}>
                    <Link
                      to="/my-reports"
                      onClick={() => setShowNotifications(false)}
                      style={{ fontSize: '12px', color: '#0284c7', fontWeight: '600', textDecoration: 'none' }}
                    >
                      View All Reports & Badges →
                    </Link>
                  </div>
                </div>
              )}
            </div>

            <span className="nav-user-greeting" style={{ margin: '0 4px', fontSize: '13px', color: '#64748b' }}>
              Hi, <strong style={{ color: '#0f172a' }}>{user.name || 'Citizen'}</strong>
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