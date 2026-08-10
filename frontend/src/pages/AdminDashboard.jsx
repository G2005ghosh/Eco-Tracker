import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/useAuth';
import { issueService } from '../services/issueService';

const API_BASE_URL = import.meta.env.VITE_API_URL;

const AdminDashboard = () => {
  const { user } = useAuth();
  const [issues, setIssues] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  // Filtering & Search states
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [severityFilter, setSeverityFilter] = useState('All');
  
  // Modal state for viewing high-res evidence photos
  const [previewImage, setPreviewImage] = useState(null);
  const [showUserDirectory, setShowUserDirectory] = useState(false);

  // Fetch real issues and users data on component mount
  useEffect(() => {
    loadAdminData();
  }, []);

  const loadAdminData = async () => {
    try {
      setLoading(true);
      setError('');

      // Fetch issues from issueService
      const issueData = await issueService.getAllIssues();
      setIssues(Array.isArray(issueData) ? issueData : []);

      // Fetch all registered users. Failure here should not hide the dashboard.
      try {
      const token = sessionStorage.getItem('token');

      const usersRes = await fetch(`${API_BASE_URL}/users`, {
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        }
      });

      if (usersRes.ok) {
        const userData = await usersRes.json();
        setUsers(Array.isArray(userData) ? userData : []);
      } else if (usersRes.status === 401) {
        sessionStorage.removeItem('token');
        sessionStorage.removeItem('eco_tracker_user');
        window.location.replace('/login');
        return;
      }
      } catch (userError) {
        console.warn('User directory unavailable:', userError);
        setUsers([]);
      }
    } catch (err) {
      console.error('Failed to load admin dashboard data:', err);
      setError('Failed to connect to backend server. Please ensure Flask/Node is running.');
    } finally {
      setLoading(false);
    }
  };

  // Real Status Change Handler via API for Issues
  const handleStatusChange = async (id, newStatus) => {
    try {
      await issueService.updateIssueStatus(id, { status: newStatus });
      setIssues(prevIssues =>
        prevIssues.map(issue =>
          (issue._id === id || issue.id === id) ? { ...issue, status: newStatus } : issue
        )
      );
    } catch (err) {
      console.error('Failed to update status:', err);
      alert('Error updating issue status on server.');
    }
  };

  // Delete User Handler
  const handleDeleteUser = async (userId) => {
    if (!window.confirm('⚠️ Are you sure you want to remove this user? This action cannot be undone.')) {
      return;
    }

    try {
      const token = sessionStorage.getItem('token');

      const res = await fetch(`${API_BASE_URL}/users/${userId}`, {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        }
      });

      if (res.ok) {
        setUsers(prevUsers => prevUsers.filter(u => (u._id || u.id) !== userId));
      } else {
        alert('Failed to delete user from database.');
      }
    } catch (err) {
      console.error('Error deleting user:', err);
      alert('Error deleting user.');
    }
  };

  // Filter Logic for Issues
  const filteredIssues = issues.filter(issue => {
    const title = issue.title || '';
    const issueId = String(issue._id || issue.id || '');
    const reportedBy = issue.reportedBy || issue.userName || 'Citizen';

    const matchesSearch = title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          issueId.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          reportedBy.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = statusFilter === 'All' || issue.status === statusFilter;
    const matchesSeverity = severityFilter === 'All' || issue.severity === severityFilter;

    return matchesSearch && matchesStatus && matchesSeverity;
  });

  // KPI Calculations based on real data
  const totalIssues = issues.length;
  const pendingCount = issues.filter(i => i.status === 'Pending').length;
  const inProgressCount = issues.filter(i => i.status === 'In Progress').length;
  const resolvedCount = issues.filter(i => i.status === 'Resolved').length;
  const resolutionRate = Math.round((resolvedCount / totalIssues) * 100) || 0;
  const totalUsers = users.length;
  const adminCount = users.filter(u => (u.role || '').toLowerCase().includes('admin')).length;

  if (loading) {
    return (
      <div className="admin-container" style={{ textAlign: 'center', padding: '5rem', background: '#f8fafc', minHeight: '100vh' }}>
        <h2 style={{ color: '#6366f1' }}>🚀 Loading Colorful Control Center...</h2>
      </div>
    );
  }

  return (
    <div className="admin-container" style={{ backgroundColor: '#f1f5f9', minHeight: '100vh', paddingBottom: '50px' }}>
      {error && <div className="auth-error-alert" style={{ marginBottom: '1.5rem' }}>⚠️ {error}</div>}

      {/* VIBRANT HEADER */}
      <div className="admin-header" style={{
        background: 'linear-gradient(135deg, #6366f1 0%, #a855f7 50%, #ec4899 100%)',
        color: '#ffffff',
        padding: '35px 40px',
        borderRadius: '0 0 24px 24px',
        boxShadow: '0 10px 25px rgba(99, 102, 241, 0.3)',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: '30px'
      }}>
        <div>
          <span className="admin-badge" style={{ background: 'rgba(255, 255, 255, 0.2)', color: '#fff', padding: '6px 14px', borderRadius: '20px', fontSize: '12px', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '1px' }}>
            🛡️ Executive Console
          </span>
          <h1 style={{ margin: '12px 0 6px 0', fontSize: '30px', fontWeight: '800' }}>District Analytics & Operations</h1>
          <p style={{ margin: 0, opacity: 0.9, fontSize: '15px' }}>Real-time environmental issue response and community management</p>
        </div>
        <div className="admin-profile-tag" style={{ background: 'rgba(255, 255, 255, 0.15)', padding: '12px 20px', borderRadius: '14px', backdropFilter: 'blur(5px)' }}>
          <span style={{ display: 'block', fontSize: '12px', opacity: 0.8 }}>Logged in as:</span>
          <strong style={{ fontSize: '16px' }}>{user?.name || 'Administrator'}</strong>
        </div>
      </div>

      <div style={{ maxWidth: '1280px', margin: '0 auto', padding: '0 20px' }}>

        {/* KPI Metrics Row */}
        <div className="kpi-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '20px', marginBottom: '35px' }}>
          
          <div className="kpi-card kpi-card-total" style={{ background: 'linear-gradient(135deg, #3b82f6 0%, #1d4ed8 100%)', color: '#fff', padding: '24px', borderRadius: '16px', boxShadow: '0 8px 20px rgba(59, 130, 246, 0.25)' }}>
            <div className="kpi-icon total" style={{ fontSize: '24px', marginBottom: '10px' }}>📊</div>
            <div className="kpi-data">
              <span className="kpi-label" style={{ fontSize: '13px', opacity: 0.9, fontWeight: '600' }}>Total Reports</span>
              <div className="kpi-value" style={{ fontSize: '32px', fontWeight: '800', margin: '6px 0' }}>{totalIssues}</div>
              <span className="kpi-trend positive" style={{ fontSize: '12px', background: 'rgba(255,255,255,0.2)', padding: '2px 8px', borderRadius: '6px' }}>Live DB Synced</span>
            </div>
          </div>

          <div className="kpi-card kpi-card-pending" style={{ background: 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)', color: '#fff', padding: '24px', borderRadius: '16px', boxShadow: '0 8px 20px rgba(245, 158, 11, 0.25)' }}>
            <div className="kpi-icon pending" style={{ fontSize: '24px', marginBottom: '10px' }}>⚠️</div>
            <div className="kpi-data">
              <span className="kpi-label" style={{ fontSize: '13px', opacity: 0.9, fontWeight: '600' }}>Pending Triage</span>
              <div className="kpi-value" style={{ fontSize: '32px', fontWeight: '800', margin: '6px 0' }}>{pendingCount}</div>
              <span className="kpi-subtext" style={{ fontSize: '12px', opacity: 0.9 }}>Needs action</span>
            </div>
          </div>

          <div className="kpi-card kpi-card-progress" style={{ background: 'linear-gradient(135deg, #06b6d4 0%, #0e7490 100%)', color: '#fff', padding: '24px', borderRadius: '16px', boxShadow: '0 8px 20px rgba(6, 182, 212, 0.25)' }}>
            <div className="kpi-icon progress" style={{ fontSize: '24px', marginBottom: '10px' }}>⚙️</div>
            <div className="kpi-data">
              <span className="kpi-label" style={{ fontSize: '13px', opacity: 0.9, fontWeight: '600' }}>In Progress</span>
              <div className="kpi-value" style={{ fontSize: '32px', fontWeight: '800', margin: '6px 0' }}>{inProgressCount}</div>
              <span className="kpi-subtext" style={{ fontSize: '12px', opacity: 0.9 }}>Dispatched teams</span>
            </div>
          </div>

          <div className="kpi-card kpi-card-resolved" style={{ background: 'linear-gradient(135deg, #10b981 0%, #047857 100%)', color: '#fff', padding: '24px', borderRadius: '16px', boxShadow: '0 8px 20px rgba(16, 185, 129, 0.25)' }}>
            <div className="kpi-icon resolved" style={{ fontSize: '24px', marginBottom: '10px' }}>✅</div>
            <div className="kpi-data">
              <span className="kpi-label" style={{ fontSize: '13px', opacity: 0.9, fontWeight: '600' }}>Resolution Rate</span>
              <div className="kpi-value" style={{ fontSize: '32px', fontWeight: '800', margin: '6px 0' }}>{resolutionRate}%</div>
              <div className="kpi-progress-bar" style={{ background: 'rgba(255,255,255,0.3)', borderRadius: '4px', height: '6px', overflow: 'hidden', marginTop: '6px' }}>
                <div className="kpi-progress-fill" style={{ width: `${resolutionRate}%`, background: '#fff', height: '100%' }}></div>
              </div>
            </div>
          </div>

          <div
            className="kpi-card kpi-card-users kpi-card-clickable"
            role="button"
            tabIndex={0}
            aria-expanded={showUserDirectory}
            aria-controls="community-user-directory"
            onClick={() => setShowUserDirectory((open) => !open)}
            onKeyDown={(event) => {
              if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault();
                setShowUserDirectory((open) => !open);
              }
            }}
            style={{ background: 'linear-gradient(135deg, #8b5cf6 0%, #6d28d9 100%)', color: '#fff', padding: '24px', borderRadius: '16px', boxShadow: '0 8px 20px rgba(139, 92, 246, 0.25)' }}
          >
            <div className="kpi-icon users" style={{ fontSize: '24px', marginBottom: '10px' }}>👥</div>
            <div className="kpi-data">
              <span className="kpi-label" style={{ fontSize: '13px', opacity: 0.9, fontWeight: '600' }}>Community Users</span>
              <div className="kpi-value" style={{ fontSize: '32px', fontWeight: '800', margin: '6px 0' }}>{totalUsers}</div>
              <span className="kpi-subtext" style={{ fontSize: '12px', opacity: 0.9 }}>{adminCount} Admins registered</span>
            </div>
          </div>

        </div>

        {/* USER MANAGEMENT PANEL SECTION */}
        {showUserDirectory && (
        <div id="community-user-directory" className="community-user-directory" style={{ background: '#ffffff', borderRadius: '20px', padding: '30px', boxShadow: '0 10px 30px rgba(0,0,0,0.04)', border: '1px solid #e2e8f0', marginBottom: '40px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
            <div>
              <h2 style={{ margin: '0 0 6px 0', fontSize: '20px', color: '#1e293b', fontWeight: '700' }}>
                👥 Community User Directory & Access Management
              </h2>
              <p style={{ margin: 0, fontSize: '13px', color: '#64748b' }}>
                Monitor all registered platform users, distinguish between normal users and administrators, or remove accounts.
              </p>
            </div>
          </div>

          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
              <thead>
                <tr style={{ borderBottom: '2px solid #f1f5f9', color: '#64748b', fontSize: '12px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                  <th style={{ padding: '12px 16px' }}>User Name</th>
                  <th style={{ padding: '12px 16px' }}>Email Address</th>
                  <th style={{ padding: '12px 16px' }}>Role Type</th>
                  <th style={{ padding: '12px 16px', textAlign: 'right' }}>Management Action</th>
                </tr>
              </thead>
              <tbody>
                {users.length > 0 ? (
                  users.map((uItem) => {
                    const userId = uItem._id || uItem.id;
                    const isAdmin = (uItem.role || '').toLowerCase().includes('admin');
                    return (
                      <tr key={userId} style={{ borderBottom: '1px solid #f8fafc', transition: 'background 0.2s' }}>
                        <td style={{ padding: '16px', fontWeight: '600', color: '#334155' }}>
                          {uItem.name || 'Unnamed User'}
                        </td>
                        <td style={{ padding: '16px', color: '#64748b', fontSize: '14px' }}>
                          {uItem.email}
                        </td>
                        <td style={{ padding: '16px' }}>
                          <span style={{
                            padding: '6px 12px',
                            borderRadius: '20px',
                            fontSize: '12px',
                            fontWeight: '700',
                            backgroundColor: isAdmin ? '#fdf4ff' : '#eff6ff',
                            color: isAdmin ? '#a855f7' : '#2563eb',
                            border: `1px solid ${isAdmin ? '#e879f9' : '#93c5fd'}`
                          }}>
                            {isAdmin ? '👑 Administrator' : '👤 Normal User'}
                          </span>
                        </td>
                        <td style={{ padding: '16px', textAlign: 'right' }}>
                          <button
                            onClick={() => handleDeleteUser(userId)}
                            style={{
                              background: '#fee2e2',
                              color: '#dc2626',
                              border: '1px solid #fca5a5',
                              padding: '8px 14px',
                              borderRadius: '8px',
                              fontSize: '13px',
                              fontWeight: '600',
                              cursor: 'pointer',
                              transition: 'background 0.2s'
                            }}
                          >
                            🗑️ Remove User
                          </button>
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan="4" style={{ textAlign: 'center', padding: '30px', color: '#94a3b8' }}>
                      No users found in the database.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
        )}

        {/* Main Environmental Operations Table Container */}
        <div className="table-wrapper" style={{ background: '#ffffff', borderRadius: '20px', padding: '30px', boxShadow: '0 10px 30px rgba(0,0,0,0.04)', border: '1px solid #e2e8f0' }}>
          
          <div style={{ marginBottom: '20px' }}>
            <h2 style={{ margin: '0 0 6px 0', fontSize: '20px', color: '#1e293b', fontWeight: '700' }}>
              📋 Environmental Incident Reports Triage
            </h2>
            <p style={{ margin: 0, fontSize: '13px', color: '#64748b' }}>
              Filter, review evidence details, and change the live status of submitted district issues.
            </p>
          </div>

          <div className="table-toolbar" style={{ display: 'flex', flexWrap: 'wrap', gap: '15px', justifyContent: 'space-between', marginBottom: '24px' }}>
            <div className="search-box" style={{ display: 'flex', alignItems: 'center', background: '#f8fafc', border: '1px solid #cbd5e1', borderRadius: '10px', padding: '8px 14px', flex: '1', minWidth: '260px' }}>
              <span style={{ marginRight: '8px' }}>🔍</span>
              <input
                type="text"
                placeholder="Search by ID, title, or reporter..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                style={{ border: 'none', background: 'transparent', outline: 'none', width: '100%', fontSize: '14px' }}
              />
            </div>

            <div className="filter-group" style={{ display: 'flex', gap: '10px' }}>
              <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} style={{ padding: '8px 12px', borderRadius: '10px', border: '1px solid #cbd5e1', background: '#f8fafc', fontSize: '14px', outline: 'none' }}>
                <option value="All">All Statuses</option>
                <option value="Pending">Pending</option>
                <option value="In Progress">In Progress</option>
                <option value="Resolved">Resolved</option>
              </select>

              <select value={severityFilter} onChange={(e) => setSeverityFilter(e.target.value)} style={{ padding: '8px 12px', borderRadius: '10px', border: '1px solid #cbd5e1', background: '#f8fafc', fontSize: '14px', outline: 'none' }}>
                <option value="All">All Severities</option>
                <option value="Critical">Critical</option>
                <option value="High">High</option>
                <option value="Medium">Medium</option>
                <option value="Low">Low</option>
              </select>
            </div>
          </div>

          {/* Dynamic Data Table */}
          <table className="admin-table" style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
            <thead>
              <tr style={{ borderBottom: '2px solid #f1f5f9', color: '#64748b', fontSize: '12px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                <th style={{ padding: '12px 14px' }}>Issue ID</th>
                <th style={{ padding: '12px 14px' }}>Incident Details</th>
                <th style={{ padding: '12px 14px' }}>Category</th>
                <th style={{ padding: '12px 14px' }}>Severity</th>
                <th style={{ padding: '12px 14px' }}>Date</th>
                <th style={{ padding: '12px 14px' }}>Status</th>
                <th style={{ padding: '12px 14px' }}>Quick Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredIssues.length > 0 ? (
                filteredIssues.map((issue) => {
                  const uniqueKey = issue._id || issue.id;
                  const displayId = uniqueKey ? String(uniqueKey).slice(-6) : 'N/A';
                  const issueDate = issue.createdAt ? issue.createdAt.split('T')[0] : (issue.date || 'Recent');

                  return (
                    <tr key={uniqueKey} style={{ borderBottom: '1px solid #f8fafc' }}>
                      <td className="font-mono" style={{ padding: '14px', fontSize: '13px', fontWeight: '600', color: '#475569' }}>{displayId}</td>
                      <td style={{ padding: '14px' }}>
                        <div className="issue-title-cell" style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                          {issue.imageUrl && (
                            <img 
                              src={issue.imageUrl} 
                              alt={issue.title} 
                              style={{
                                width: '42px', 
                                height: '42px', 
                                borderRadius: '8px', 
                                objectFit: 'cover', 
                                cursor: 'pointer',
                                border: '1px solid #cbd5e1',
                                flexShrink: 0
                              }}
                              onClick={() => setPreviewImage(issue.imageUrl)}
                              title="Click to view full photo evidence"
                            />
                          )}
                          <div>
                            <strong style={{ color: '#1e293b', fontSize: '14px' }}>{issue.title}</strong>
                            <br />
                            <small style={{ color: '#64748b', fontSize: '12px' }}>
                              Reported by: {issue.reportedBy || issue.userName || 'Citizen'} ({issue.area || 'Zone'})
                            </small>
                          </div>
                        </div>
                      </td>
                      <td style={{ padding: '14px' }}><span className="badge-chip" style={{ background: '#f1f5f9', padding: '4px 10px', borderRadius: '6px', fontSize: '12px', fontWeight: '600', color: '#475569' }}>{issue.category}</span></td>
                      <td style={{ padding: '14px' }}>
                        <span className={`severity-chip ${issue.severity?.toLowerCase() || 'medium'}`} style={{ fontWeight: '600', fontSize: '12px' }}>
                          {issue.severity || 'Medium'}
                        </span>
                      </td>
                      <td className="text-muted" style={{ padding: '14px', fontSize: '13px', color: '#64748b' }}>{issueDate}</td>
                      <td style={{ padding: '14px' }}>
                        <span className={`status-pill ${issue.status?.toLowerCase().replace(' ', '-') || 'pending'}`} style={{ fontSize: '12px', fontWeight: '600' }}>
                          {issue.status || 'Pending'}
                        </span>
                      </td>
                      <td style={{ padding: '14px' }}>
                        <select
                          className="action-select"
                          value={issue.status || 'Pending'}
                          onChange={(e) => handleStatusChange(uniqueKey, e.target.value)}
                          style={{ padding: '6px 10px', borderRadius: '8px', border: '1px solid #cbd5e1', background: '#f8fafc', fontSize: '13px', outline: 'none' }}
                        >
                          <option value="Pending">Set: Pending</option>
                          <option value="In Progress">Set: In Progress</option>
                          <option value="Resolved">Set: Resolved</option>
                        </select>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan="7" className="no-data-cell" style={{ textAlign: 'center', padding: '30px', color: '#94a3b8' }}>
                    No incident reports matching your filter criteria.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Lightbox Modal for Photo Inspection */}
        {previewImage && (
          <div 
            className="modal-overlay" 
            style={{
              position: 'fixed',
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              backgroundColor: 'rgba(15, 23, 42, 0.75)',
              backdropFilter: 'blur(4px)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              zIndex: 9999
            }}
            onClick={() => setPreviewImage(null)}
          >
            <div 
              style={{
                background: '#ffffff',
                padding: '1.5rem',
                borderRadius: '16px',
                maxWidth: '600px',
                width: '90%',
                boxShadow: '0 20px 25px -5px rgba(0,0,0,0.2)'
              }}
              onClick={(e) => e.stopPropagation()}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                <h3 style={{ margin: 0, fontSize: '1.1rem', color: '#0f172a' }}>📷 Photo Evidence Inspection</h3>
                <button 
                  onClick={() => setPreviewImage(null)} 
                  style={{ background: 'none', border: 'none', fontSize: '1.25rem', cursor: 'pointer', color: '#64748b' }}
                >
                  ✕
                </button>
              </div>
              <img 
                src={previewImage} 
                alt="Incident evidence full view" 
                style={{ width: '100%', maxHeight: '450px', objectFit: 'contain', borderRadius: '8px' }} 
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminDashboard;
