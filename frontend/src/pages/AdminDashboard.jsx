import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/useAuth';
import { issueService } from '../services/issueService';
import { deleteUser, getAllUsers, setUserSuspension } from '../services/adminService';
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';

const CATEGORY_CONFIG = [
  { name: 'Waste',           icon: '🗑️',  color: '#3b82f6', bg: '#eff6ff', border: '#bfdbfe' },
  { name: 'Infrastructure',  icon: '🏗️',  color: '#10b981', bg: '#f0fdf4', border: '#bbf7d0' },
  { name: 'Water',           icon: '💧',  color: '#ef4444', bg: '#fef2f2', border: '#fecaca' },
  { name: 'Public Property', icon: '🏛️',  color: '#f59e0b', bg: '#fffbeb', border: '#fde68a' },
  { name: 'Other',           icon: '📋',  color: '#06b6d4', bg: '#ecfeff', border: '#a5f3fc' },
];

const NAV_ITEMS = [
  { id: 'overview',   icon: '🏠', label: 'System Overview' },
  { id: 'issues',     icon: '📋', label: 'Issues Management' },
  { id: 'users',      icon: '👥', label: 'User Management' },
  { id: 'analytics',  icon: '📊', label: 'Analytics' },
  { id: 'settings',   icon: '⚙️', label: 'Settings' },
];

const AdminDashboard = () => {
  const { user } = useAuth();
  const [issues, setIssues]   = useState([]);
  const [users, setUsers]     = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError]     = useState('');
  const [activeNav, setActiveNav] = useState('overview');

  const [searchQuery, setSearchQuery]       = useState('');
  const [statusFilter, setStatusFilter]     = useState('All');
  const [severityFilter, setSeverityFilter] = useState('All');
  const [previewImage, setPreviewImage]     = useState(null);

  useEffect(() => { loadAdminData(); }, []);

  const loadAdminData = async () => {
    try {
      setLoading(true);
      setError('');
      const issueData = await issueService.getAllIssues();
      setIssues(Array.isArray(issueData) ? issueData : []);
      try {
        const userData = await getAllUsers();
        setUsers(Array.isArray(userData) ? userData : []);
      } catch { setUsers([]); }
    } catch (err) {
      setError('Failed to connect to backend server.');
    } finally {
      setLoading(false);
    }
  };

  const handleStatusChange = async (id, newStatus) => {
    try {
      const update = { status: newStatus };
      if (newStatus === 'Resolved') {
        const adminNote = window.prompt('Resolution note (required):');
        if (!adminNote?.trim()) return;
        update.adminNote = adminNote.trim();
        update.resolutionPhotoUrl = (window.prompt('Resolution photo URL (optional):') || '').trim();
      }
      await issueService.updateIssueStatus(id, update);
      setIssues(prev => prev.map(i => (i._id === id || i.id === id) ? { ...i, status: newStatus } : i));
    } catch { alert('Error updating issue status.'); }
  };

  const handleDeleteUser = async (userId) => {
    if (!window.confirm('Remove this user? This cannot be undone.')) return;
    try {
      await deleteUser(userId);
      setUsers(prev => prev.filter(u => (u._id || u.id) !== userId));
    } catch { alert('Error deleting user.'); }
  };

  const handleSuspension = async (userId, suspended) => {
    if (!window.confirm(`${suspended ? 'Suspend' : 'Reactivate'} this user?`)) return;
    try {
      await setUserSuspension(userId, suspended);
      setUsers(prev => prev.map(u => (u._id || u.id) === userId ? { ...u, isSuspended: suspended } : u));
    } catch (err) { alert(err.message); }
  };

  // ── Derived stats ──────────────────────────────────────────────
  const totalIssues    = issues.length;
  const pendingCount   = issues.filter(i => i.status === 'Pending').length;
  const inProgCount    = issues.filter(i => i.status === 'In Progress').length;
  const resolvedCount  = issues.filter(i => i.status === 'Resolved').length;
  const totalUsers     = users.length;
  const adminCount     = users.filter(u => (u.role || '').toLowerCase().includes('admin')).length;

  const categoryCounts = CATEGORY_CONFIG.map(cat => ({
    ...cat,
    count: issues.filter(i => (i.category || 'Other') === cat.name).length,
  }));

  const recentIssues = [...issues]
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    .slice(0, 5);

  const statusChartData = [
    { label: 'Pending',     value: pendingCount  },
    { label: 'In Progress', value: inProgCount   },
    { label: 'Resolved',    value: resolvedCount },
  ];
  const PIE_COLORS = ['#f59e0b', '#06b6d4', '#10b981'];

  const categoryChartData = Object.entries(
    issues.reduce((acc, i) => { const c = i.category || 'Other'; acc[c] = (acc[c] || 0) + 1; return acc; }, {})
  ).sort(([,a],[,b]) => b - a);

  const filteredIssues = issues.filter(issue => {
    const title      = (issue.title || '').toLowerCase();
    const id         = String(issue._id || issue.id || '').toLowerCase();
    const reporter   = (issue.reportedBy || issue.userName || '').toLowerCase();
    const q          = searchQuery.toLowerCase();
    const matchSearch   = title.includes(q) || id.includes(q) || reporter.includes(q);
    const matchStatus   = statusFilter   === 'All' || issue.status   === statusFilter;
    const matchSeverity = severityFilter === 'All' || issue.severity === severityFilter;
    return matchSearch && matchStatus && matchSeverity;
  });

  if (loading) return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh', background: '#f1f5f9' }}>
      <div style={{ textAlign: 'center' }}>
        <div style={{ fontSize: '2.5rem', marginBottom: '12px' }}>⚙️</div>
        <p style={{ color: '#6366f1', fontWeight: '600', fontSize: '1.1rem' }}>Loading Command Center...</p>
      </div>
    </div>
  );

  return (
    <div style={{ display: 'flex', minHeight: '100vh', fontFamily: 'system-ui, sans-serif', background: '#f1f5f9' }}>

      {/* ── LEFT SIDEBAR ─────────────────────────────────────── */}
      <aside style={{
        width: '220px', flexShrink: 0,
        background: 'linear-gradient(180deg, #1e293b 0%, #0f172a 100%)',
        color: '#e2e8f0', display: 'flex', flexDirection: 'column',
        position: 'sticky', top: 0, height: '100vh', overflowY: 'auto',
      }}>
        {/* Logo */}
        <div style={{ padding: '24px 20px 20px', borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
          <div style={{ fontSize: '22px', fontWeight: '800', color: '#ffffff', letterSpacing: '-0.5px' }}>
            🌱 EcoTracker
          </div>
          <div style={{ fontSize: '11px', color: '#94a3b8', marginTop: '4px', textTransform: 'uppercase', letterSpacing: '1px' }}>
            Command Center
          </div>
        </div>

        {/* Nav Items */}
        <nav style={{ padding: '16px 10px', flex: 1 }}>
          {NAV_ITEMS.map(item => (
            <button key={item.id} onClick={() => setActiveNav(item.id)} style={{
              display: 'flex', alignItems: 'center', gap: '12px',
              width: '100%', padding: '11px 14px', borderRadius: '10px',
              border: 'none', cursor: 'pointer', textAlign: 'left',
              marginBottom: '4px', fontSize: '14px', fontWeight: '500',
              background: activeNav === item.id ? 'rgba(99,102,241,0.25)' : 'transparent',
              color: activeNav === item.id ? '#a5b4fc' : '#94a3b8',
              borderLeft: activeNav === item.id ? '3px solid #6366f1' : '3px solid transparent',
              transition: 'all 0.15s',
            }}>
              <span style={{ fontSize: '16px' }}>{item.icon}</span>
              {item.label}
            </button>
          ))}
        </nav>

        {/* Admin Profile */}
        <div style={{ padding: '16px 20px', borderTop: '1px solid rgba(255,255,255,0.08)' }}>
          <div style={{ fontSize: '12px', color: '#64748b' }}>Logged in as</div>
          <div style={{ fontWeight: '700', color: '#e2e8f0', marginTop: '2px' }}>{user?.name || 'Administrator'}</div>
          <div style={{ fontSize: '11px', color: '#6366f1', marginTop: '2px' }}>🛡️ Super Admin</div>
        </div>
      </aside>

      {/* ── MAIN CONTENT ─────────────────────────────────────── */}
      <main style={{ flex: 1, padding: '28px 32px', overflowY: 'auto' }}>

        {error && (
          <div style={{ background: '#fee2e2', color: '#dc2626', padding: '12px 16px', borderRadius: '8px', marginBottom: '20px', fontSize: '14px' }}>
            ⚠️ {error}
          </div>
        )}

        {/* Page Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '28px' }}>
          <div>
            <div style={{ fontSize: '13px', color: '#64748b', fontWeight: '500', marginBottom: '4px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
              Admin Dashboard
            </div>
            <h1 style={{ margin: 0, fontSize: '26px', fontWeight: '800', color: '#0f172a' }}>
              {NAV_ITEMS.find(n => n.id === activeNav)?.icon} {NAV_ITEMS.find(n => n.id === activeNav)?.label}
            </h1>
          </div>
          <button
            onClick={loadAdminData}
            style={{ padding: '10px 20px', background: '#6366f1', color: '#fff', border: 'none', borderRadius: '10px', fontWeight: '600', fontSize: '14px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '8px' }}
          >
            🔄 Refresh Data
          </button>
        </div>

        {/* ── CATEGORY CARDS ROW ────────────────────────────── */}
        <section style={{ marginBottom: '24px' }}>
          <div style={{ fontSize: '12px', color: '#64748b', fontWeight: '600', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '12px' }}>
            Issues by Category
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: '14px' }}>
            {categoryCounts.map(cat => (
              <div key={cat.name} style={{
                background: cat.bg, border: `1px solid ${cat.border}`,
                borderRadius: '14px', padding: '20px 16px', textAlign: 'center',
                boxShadow: '0 2px 8px rgba(0,0,0,0.04)',
              }}>
                <div style={{ fontSize: '28px', marginBottom: '8px' }}>{cat.icon}</div>
                <div style={{ fontSize: '13px', fontWeight: '600', color: '#475569', marginBottom: '6px' }}>{cat.name}</div>
                <div style={{ fontSize: '36px', fontWeight: '900', color: cat.color, lineHeight: 1 }}>{cat.count}</div>
              </div>
            ))}
          </div>
        </section>

        {/* ── MIDDLE ROW: WORKLOAD + RECENT ALERTS ─────────── */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px', marginBottom: '24px' }}>

          {/* Active Workload Queue */}
          <div style={{ background: '#fff', borderRadius: '16px', padding: '22px', border: '1px solid #e2e8f0', boxShadow: '0 2px 8px rgba(0,0,0,0.04)' }}>
            <div style={{ fontWeight: '700', fontSize: '15px', color: '#1e293b', marginBottom: '16px' }}>
              ⚡ Active Workload Queue
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '12px' }}>
              {[
                { label: 'Pending',     count: pendingCount,  color: '#f59e0b', bg: '#fffbeb' },
                { label: 'In Progress', count: inProgCount,   color: '#06b6d4', bg: '#ecfeff' },
                { label: 'Resolved',    count: resolvedCount, color: '#10b981', bg: '#f0fdf4' },
              ].map(item => (
                <div key={item.label} style={{ textAlign: 'center', background: item.bg, borderRadius: '10px', padding: '14px 8px' }}>
                  <div style={{ fontSize: '32px', fontWeight: '900', color: item.color }}>{String(item.count).padStart(2, '0')}</div>
                  <div style={{ fontSize: '12px', color: '#64748b', fontWeight: '600', marginTop: '4px' }}>{item.label}</div>
                </div>
              ))}
            </div>
            <div style={{ marginTop: '16px', paddingTop: '14px', borderTop: '1px solid #f1f5f9', display: 'flex', justifyContent: 'space-between', fontSize: '13px', color: '#64748b' }}>
              <span>👥 <strong>{totalUsers}</strong> Users</span>
              <span>👑 <strong>{adminCount}</strong> Admins</span>
              <span>📊 <strong>{totalIssues}</strong> Total Issues</span>
            </div>
          </div>

          {/* Recent Alerts */}
          <div style={{ background: '#fff', borderRadius: '16px', padding: '22px', border: '1px solid #e2e8f0', boxShadow: '0 2px 8px rgba(0,0,0,0.04)' }}>
            <div style={{ fontWeight: '700', fontSize: '15px', color: '#1e293b', marginBottom: '14px' }}>
              🔔 Recent Alerts
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {recentIssues.length > 0 ? recentIssues.map(issue => {
                const severityColors = { Critical: '#dc2626', High: '#ea580c', Medium: '#d97706', Low: '#16a34a' };
                const dot = severityColors[issue.severity] || '#6366f1';
                return (
                  <div key={issue._id || issue.id} style={{ display: 'flex', alignItems: 'flex-start', gap: '10px' }}>
                    <span style={{ width: 8, height: 8, borderRadius: '50%', background: dot, marginTop: '5px', flexShrink: 0 }} />
                    <div>
                      <div style={{ fontSize: '13px', fontWeight: '600', color: '#1e293b' }}>{issue.title}</div>
                      <div style={{ fontSize: '11px', color: '#94a3b8', marginTop: '2px' }}>
                        {issue.category} · {issue.createdAt ? issue.createdAt.split('T')[0] : 'Recent'} · by {issue.reportedBy || 'Citizen'}
                      </div>
                    </div>
                  </div>
                );
              }) : (
                <p style={{ color: '#94a3b8', fontSize: '13px' }}>No recent issues.</p>
              )}
            </div>
          </div>
        </div>

        {/* ── ANALYTICS CHARTS ─────────────────────────────── */}
        <section style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px', marginBottom: '24px' }}>
          <div style={{ background: '#fff', borderRadius: '16px', padding: '24px', border: '1px solid #e2e8f0', boxShadow: '0 2px 8px rgba(0,0,0,0.04)' }}>
            <div style={{ fontWeight: '700', fontSize: '15px', color: '#1e293b', marginBottom: '4px' }}>📊 Report Status Overview</div>
            <div style={{ fontSize: '12px', color: '#64748b', marginBottom: '16px' }}>Live distribution — {totalIssues} total</div>
            {totalIssues > 0 ? (
              <ResponsiveContainer width="100%" height={240}>
                <PieChart>
                  <Pie data={statusChartData} dataKey="value" nameKey="label" cx="50%" cy="50%" outerRadius={90} innerRadius={50} paddingAngle={3} label={({ label, value }) => `${label}: ${value}`}>
                    {statusChartData.map((_, i) => <Cell key={i} fill={PIE_COLORS[i]} />)}
                  </Pie>
                  <Tooltip /><Legend />
                </PieChart>
              </ResponsiveContainer>
            ) : <p style={{ textAlign: 'center', color: '#94a3b8', padding: '40px 0' }}>No data yet.</p>}
          </div>

          <div style={{ background: '#fff', borderRadius: '16px', padding: '24px', border: '1px solid #e2e8f0', boxShadow: '0 2px 8px rgba(0,0,0,0.04)' }}>
            <div style={{ fontWeight: '700', fontSize: '15px', color: '#1e293b', marginBottom: '4px' }}>📈 Category Breakdown</div>
            <div style={{ fontSize: '12px', color: '#64748b', marginBottom: '16px' }}>Issues by category type</div>
            {categoryChartData.length > 0 ? (
              <ResponsiveContainer width="100%" height={240}>
                <BarChart data={categoryChartData.map(([name, count]) => ({ name, count }))} layout="vertical" margin={{ left: 10 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                  <XAxis type="number" allowDecimals={false} />
                  <YAxis dataKey="name" type="category" width={100} tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Bar dataKey="count" fill="#6366f1" radius={[0, 6, 6, 0]} barSize={20} />
                </BarChart>
              </ResponsiveContainer>
            ) : <p style={{ textAlign: 'center', color: '#94a3b8', padding: '40px 0' }}>No data yet.</p>}
          </div>
        </section>

        {/* ── ISSUES TABLE ─────────────────────────────────── */}
        <section style={{ background: '#fff', borderRadius: '16px', padding: '24px', border: '1px solid #e2e8f0', boxShadow: '0 2px 8px rgba(0,0,0,0.04)', marginBottom: '24px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '18px', flexWrap: 'wrap', gap: '12px' }}>
            <div>
              <div style={{ fontWeight: '700', fontSize: '16px', color: '#1e293b' }}>📋 Incident Reports Triage</div>
              <div style={{ fontSize: '12px', color: '#64748b', marginTop: '2px' }}>Filter and update issue statuses</div>
            </div>
            <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
              <div style={{ display: 'flex', alignItems: 'center', background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '8px', padding: '7px 12px', gap: '8px' }}>
                <span>🔍</span>
                <input type="text" placeholder="Search..." value={searchQuery} onChange={e => setSearchQuery(e.target.value)}
                  style={{ border: 'none', background: 'transparent', outline: 'none', fontSize: '13px', width: '160px' }} />
              </div>
              <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)}
                style={{ padding: '7px 10px', borderRadius: '8px', border: '1px solid #e2e8f0', background: '#f8fafc', fontSize: '13px', outline: 'none' }}>
                <option value="All">All Statuses</option>
                <option value="Pending">Pending</option>
                <option value="In Progress">In Progress</option>
                <option value="Resolved">Resolved</option>
              </select>
              <select value={severityFilter} onChange={e => setSeverityFilter(e.target.value)}
                style={{ padding: '7px 10px', borderRadius: '8px', border: '1px solid #e2e8f0', background: '#f8fafc', fontSize: '13px', outline: 'none' }}>
                <option value="All">All Severities</option>
                <option value="Critical">Critical</option>
                <option value="High">High</option>
                <option value="Medium">Medium</option>
                <option value="Low">Low</option>
              </select>
            </div>
          </div>

          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
              <thead>
                <tr style={{ borderBottom: '2px solid #f1f5f9', color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.5px', fontSize: '11px' }}>
                  {['ID', 'Incident Details', 'Category', 'Severity', 'Date', 'Status', 'Action'].map(h => (
                    <th key={h} style={{ padding: '10px 14px', textAlign: 'left', fontWeight: '700' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filteredIssues.length > 0 ? filteredIssues.map(issue => {
                  const uid = issue._id || issue.id;
                  const displayId = uid ? String(uid).slice(-6) : 'N/A';
                  const issueDate = issue.createdAt ? issue.createdAt.split('T')[0] : 'Recent';
                  const severityColors = { Critical: { bg: '#fee2e2', color: '#dc2626' }, High: { bg: '#ffedd5', color: '#ea580c' }, Medium: { bg: '#fef9c3', color: '#ca8a04' }, Low: { bg: '#dcfce7', color: '#16a34a' } };
                  const sevStyle = severityColors[issue.severity] || { bg: '#f1f5f9', color: '#64748b' };
                  const statusColors = { Pending: { bg: '#fef9c3', color: '#ca8a04' }, 'In Progress': { bg: '#dbeafe', color: '#2563eb' }, Resolved: { bg: '#dcfce7', color: '#16a34a' } };
                  const statStyle = statusColors[issue.status] || { bg: '#f1f5f9', color: '#64748b' };
                  return (
                    <tr key={uid} style={{ borderBottom: '1px solid #f8fafc' }}>
                      <td style={{ padding: '14px', fontFamily: 'monospace', color: '#64748b', fontWeight: '600' }}>{displayId}</td>
                      <td style={{ padding: '14px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                          {issue.imageUrl && (
                            <img src={issue.imageUrl} alt="" onClick={() => setPreviewImage(issue.imageUrl)}
                              style={{ width: '38px', height: '38px', objectFit: 'cover', borderRadius: '6px', cursor: 'pointer', border: '1px solid #e2e8f0', flexShrink: 0 }} />
                          )}
                          <div>
                            <div style={{ fontWeight: '600', color: '#1e293b' }}>{issue.title}</div>
                            <div style={{ fontSize: '11px', color: '#94a3b8', marginTop: '2px' }}>
                              {issue.reportedBy || 'Citizen'} · {issue.area || 'Zone'}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td style={{ padding: '14px' }}>
                        <span style={{ background: '#f1f5f9', padding: '3px 9px', borderRadius: '6px', fontSize: '12px', fontWeight: '600', color: '#475569' }}>{issue.category}</span>
                      </td>
                      <td style={{ padding: '14px' }}>
                        <span style={{ background: sevStyle.bg, color: sevStyle.color, padding: '3px 9px', borderRadius: '6px', fontSize: '12px', fontWeight: '700' }}>{issue.severity || 'Medium'}</span>
                      </td>
                      <td style={{ padding: '14px', color: '#64748b', fontSize: '12px' }}>{issueDate}</td>
                      <td style={{ padding: '14px' }}>
                        <span style={{ background: statStyle.bg, color: statStyle.color, padding: '3px 9px', borderRadius: '6px', fontSize: '12px', fontWeight: '700' }}>{issue.status || 'Pending'}</span>
                      </td>
                      <td style={{ padding: '14px' }}>
                        <select value={issue.status || 'Pending'} onChange={e => handleStatusChange(uid, e.target.value)}
                          style={{ padding: '5px 9px', borderRadius: '7px', border: '1px solid #e2e8f0', background: '#f8fafc', fontSize: '12px', outline: 'none', cursor: 'pointer' }}>
                          <option value="Pending">Set: Pending</option>
                          <option value="In Progress">Set: In Progress</option>
                          <option value="Resolved">Set: Resolved</option>
                        </select>
                      </td>
                    </tr>
                  );
                }) : (
                  <tr><td colSpan="7" style={{ textAlign: 'center', padding: '30px', color: '#94a3b8' }}>No incidents match your filters.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </section>

        {/* ── USER MANAGEMENT TABLE ────────────────────────── */}
        <section style={{ background: '#fff', borderRadius: '16px', padding: '24px', border: '1px solid #e2e8f0', boxShadow: '0 2px 8px rgba(0,0,0,0.04)' }}>
          <div style={{ fontWeight: '700', fontSize: '16px', color: '#1e293b', marginBottom: '4px' }}>👥 User Management</div>
          <div style={{ fontSize: '12px', color: '#64748b', marginBottom: '18px' }}>{totalUsers} registered users · {adminCount} admins</div>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
              <thead>
                <tr style={{ borderBottom: '2px solid #f1f5f9', color: '#64748b', fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                  {['Name', 'Email', 'Role', 'Actions'].map(h => (
                    <th key={h} style={{ padding: '10px 14px', textAlign: h === 'Actions' ? 'right' : 'left', fontWeight: '700' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {users.length > 0 ? users.map(u => {
                  const uid = u._id || u.id;
                  const isAdmin = (u.role || '').toLowerCase().includes('admin');
                  const isSuspended = Boolean(u.isSuspended);
                  return (
                    <tr key={uid} style={{ borderBottom: '1px solid #f8fafc' }}>
                      <td style={{ padding: '14px', fontWeight: '600', color: '#334155' }}>{u.name || 'Unnamed'}</td>
                      <td style={{ padding: '14px', color: '#64748b' }}>{u.email}</td>
                      <td style={{ padding: '14px' }}>
                        <span style={{ padding: '3px 10px', borderRadius: '20px', fontSize: '12px', fontWeight: '700', background: isAdmin ? '#fdf4ff' : '#eff6ff', color: isAdmin ? '#a855f7' : '#2563eb', border: `1px solid ${isAdmin ? '#e879f9' : '#93c5fd'}` }}>
                          {isAdmin ? '👑 Admin' : '👤 User'}
                        </span>
                        {isSuspended && <span style={{ marginLeft: '8px', color: '#dc2626', fontSize: '11px', fontWeight: '700' }}>SUSPENDED</span>}
                      </td>
                      <td style={{ padding: '14px', textAlign: 'right', display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
                        {!isAdmin && (
                          <button onClick={() => handleSuspension(uid, !isSuspended)}
                            style={{ background: isSuspended ? '#dcfce7' : '#fef3c7', color: isSuspended ? '#166534' : '#92400e', border: '1px solid', padding: '6px 12px', borderRadius: '7px', fontSize: '12px', fontWeight: '600', cursor: 'pointer' }}>
                            {isSuspended ? 'Reactivate' : 'Suspend'}
                          </button>
                        )}
                        <button onClick={() => handleDeleteUser(uid)}
                          style={{ background: '#fee2e2', color: '#dc2626', border: '1px solid #fca5a5', padding: '6px 12px', borderRadius: '7px', fontSize: '12px', fontWeight: '600', cursor: 'pointer' }}>
                          🗑️ Remove
                        </button>
                      </td>
                    </tr>
                  );
                }) : (
                  <tr><td colSpan="4" style={{ textAlign: 'center', padding: '30px', color: '#94a3b8' }}>No users found.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </section>

      </main>

      {/* ── IMAGE PREVIEW MODAL ───────────────────────────── */}
      {previewImage && (
        <div onClick={() => setPreviewImage(null)}
          style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.75)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 9999 }}>
          <div onClick={e => e.stopPropagation()}
            style={{ background: '#fff', padding: '1.5rem', borderRadius: '16px', maxWidth: '580px', width: '90%', boxShadow: '0 20px 25px rgba(0,0,0,0.2)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <h3 style={{ margin: 0, fontSize: '1rem', color: '#0f172a' }}>📷 Photo Evidence</h3>
              <button onClick={() => setPreviewImage(null)} style={{ background: 'none', border: 'none', fontSize: '1.25rem', cursor: 'pointer', color: '#64748b' }}>✕</button>
            </div>
            <img src={previewImage} alt="Evidence" style={{ width: '100%', maxHeight: '430px', objectFit: 'contain', borderRadius: '8px' }} />
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminDashboard;
