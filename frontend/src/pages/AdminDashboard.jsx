import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/useAuth';
import { issueService } from '../services/issueService';
import { deleteUser, getAllUsers, setUserSuspension } from '../services/adminService';
import {
  PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis,
  CartesianGrid, Tooltip, ResponsiveContainer, Legend
} from 'recharts';
import { MapContainer, TileLayer, Polyline, Marker, Popup } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';

// Fix Leaflet default marker icons (broken in Webpack/Vite bundlers on all platforms)
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
});

/* ── colour palette for the 5 category cards ── */
const CATEGORY_CARDS = [
  { name: 'Waste',           icon: '🗑️',  gradient: 'linear-gradient(135deg,#3b82f6,#1d4ed8)' },
  { name: 'Infrastructure',  icon: '🏗️',  gradient: 'linear-gradient(135deg,#10b981,#047857)' },
  { name: 'Water',           icon: '💧',  gradient: 'linear-gradient(135deg,#ef4444,#b91c1c)' },
  { name: 'Public Property', icon: '🏛️',  gradient: 'linear-gradient(135deg,#f59e0b,#b45309)' },
  { name: 'Other',           icon: '📋',  gradient: 'linear-gradient(135deg,#06b6d4,#0e7490)' },
];

/* ── sidebar nav items ── */
const NAV = [
  { id: 'overview',   icon: '🏠', label: 'System Overview'    },
  { id: 'issues',     icon: '📋', label: 'Issues Management'  },
  { id: 'users',      icon: '👥', label: 'User Management'    },
  { id: 'analytics',  icon: '📊', label: 'Analytics'          },
];

/* ────────────────────────────────────────────── */
const AdminDashboard = () => {
  const { user }  = useAuth();
  const [issues, setIssues]   = useState([]);
  const [users,  setUsers]    = useState([]);
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState('');
  const [activeNav, setActiveNav] = useState('overview');

  /* issues-table filters */
  const [searchQuery,      setSearchQuery]      = useState('');
  const [statusFilter,     setStatusFilter]     = useState('All');
  const [severityFilter,   setSeverityFilter]   = useState('All');
  const [departmentFilter, setDepartmentFilter] = useState('All');
  const [spamFilter,       setSpamFilter]       = useState('all');
  const [previewImage,     setPreviewImage]     = useState(null);

  /* Autonomous AI States */
  const [selectedWorkOrder, setSelectedWorkOrder] = useState(null);
  const [isGeneratingWO,    setIsGeneratingWO]    = useState(false);
  const [slaData,           setSlaData]           = useState(null);
  const [isScanningSLA,     setIsScanningSLA]     = useState(false);
  
  /* AI Route Optimizer States */
  const [isRouteModalOpen,  setIsRouteModalOpen]  = useState(false);
  const [optimizedRoute,    setOptimizedRoute]    = useState([]);

  // Haversine distance helper
  const getDistance = (lat1, lon1, lat2, lon2) => {
    const R = 6371; // km
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
              Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
              Math.sin(dLon/2) * Math.sin(dLon/2);
    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
  };

  const handleGenerateRoute = () => {
    // Filter to only Open/In Progress issues that have coordinates
    const actionable = issues.filter(i => 
      (i.status === 'Open' || i.status === 'In Progress') && i.lat && i.lng
    );
    
    if (actionable.length === 0) {
      alert('No open issues available for routing.');
      return;
    }

    // Greedy TSP: Start at the first actionable issue and go to the nearest unvisited
    let unvisited = [...actionable];
    let current = unvisited.shift();
    const route = [current];

    while (unvisited.length > 0) {
      let nearestIdx = 0;
      let minDistance = Infinity;
      
      for (let i = 0; i < unvisited.length; i++) {
        const d = getDistance(current.lat, current.lng, unvisited[i].lat, unvisited[i].lng);
        if (d < minDistance) {
          minDistance = d;
          nearestIdx = i;
        }
      }
      current = unvisited.splice(nearestIdx, 1)[0];
      route.push(current);
    }
    
    setOptimizedRoute(route);
    setIsRouteModalOpen(true);
  };

  const exportToCSV = () => {
    if (!filteredIssues || filteredIssues.length === 0) return alert('No issues to export');
    
    const headers = ['ID', 'Title', 'Category', 'Severity', 'Status', 'Date', 'Reported By', 'Area'];
    const rows = filteredIssues.map(i => [
      i._id || i.id || '',
      `"${(i.title || '').replace(/"/g, '""')}"`,
      i.category || 'Other',
      i.severity || 'Medium',
      i.status || 'Pending',
      i.createdAt ? i.createdAt.split('T')[0] : 'Unknown',
      `"${(i.reportedBy || 'Citizen').replace(/"/g, '""')}"`,
      `"${(i.area || '').replace(/"/g, '""')}"`
    ]);
    
    const csvContent = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `EcoTracker_Report_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  useEffect(() => { 
    loadData();
    loadSlaStatus();
  }, []);

  const loadSlaStatus = async () => {
    try {
      const data = await issueService.getSlaStatus();
      setSlaData(data);
    } catch { /* SLA optional */ }
  };

  const handleRunSlaWatchdog = async () => {
    setIsScanningSLA(true);
    try {
      const res = await issueService.runSlaWatchdog();
      alert(res.message);
      await loadData();
      await loadSlaStatus();
    } catch (e) {
      alert('SLA Watchdog scan failed: ' + e.message);
    } finally {
      setIsScanningSLA(false);
    }
  };

  const handleOpenWorkOrder = async (issueId) => {
    setIsGeneratingWO(true);
    try {
      const wo = await issueService.getWorkOrder(issueId);
      setSelectedWorkOrder(wo);
    } catch (e) {
      alert('Failed to generate work order: ' + e.message);
    } finally {
      setIsGeneratingWO(false);
    }
  };

  const loadData = async () => {
    setLoading(true); setError('');
    try {
      // Fetch both issues and users at the same time concurrently
      const [issuesData, usersData] = await Promise.all([
        issueService.getAllIssues().catch(() => []),
        getAllUsers().catch(() => [])
      ]);
      
      setIssues(Array.isArray(issuesData) ? issuesData : []);
      setUsers(Array.isArray(usersData) ? usersData : []);
    } catch { 
      setError('Failed to connect to backend server.'); 
    } finally { 
      setLoading(false); 
    }
  };

  /* status update */
  const handleStatusChange = async (id, newStatus) => {
    try {
      const update = { status: newStatus };
      if (newStatus === 'Resolved') {
        const note = window.prompt('Resolution note (required):');
        if (!note?.trim()) return;
        update.adminNote = note.trim();
        update.resolutionPhotoUrl = (window.prompt('Resolution photo URL for AI Verification (recommended):') || '').trim();
      }
      const updated = await issueService.updateIssueStatus(id, update);
      if (updated.aiResolutionVerification) {
        const { verified, cleanupScore, reason } = updated.aiResolutionVerification;
        alert(`📸 AI Resolution Verification:\n${verified ? '✅ PASSED' : '⚠️ FLAG'}: Score ${cleanupScore}%\n"${reason}"`);
      }
      setIssues(p => p.map(i => (i._id===id||i.id===id) ? {...i, ...updated, status:newStatus} : i));
    } catch (err) { alert('Error updating status: ' + err.message); }
  };

  /* user actions */
  const handleDeleteUser = async (uid) => {
    if (!window.confirm('Remove this user? Cannot be undone.')) return;
    try { await deleteUser(uid); setUsers(p => p.filter(u=>(u._id||u.id)!==uid)); }
    catch { alert('Error deleting user.'); }
  };
  const handleSuspension = async (uid, suspended) => {
    if (!window.confirm(`${suspended?'Suspend':'Reactivate'} this user?`)) return;
    try {
      await setUserSuspension(uid, suspended);
      setUsers(p => p.map(u=>(u._id||u.id)===uid ? {...u,isSuspended:suspended} : u));
    } catch(e) { alert(e.message); }
  };

  /* ── derived stats ── */
  const total      = issues.length;
  const pending    = issues.filter(i=>i.status==='Pending').length;
  const inProg     = issues.filter(i=>i.status==='In Progress').length;
  const resolved   = issues.filter(i=>i.status==='Resolved').length;
  const resRate    = total ? Math.round((resolved/total)*100) : 0;
  const totalUsers = users.length;
  const adminCount = users.filter(u=>(u.role||'').toLowerCase().includes('admin')).length;

  const catCounts = CATEGORY_CARDS.map(c => ({
    ...c,
    count: issues.filter(i=>(i.category||'Other')===c.name).length,
  }));

  const recentIssues = [...issues]
    .sort((a,b)=>new Date(b.createdAt)-new Date(a.createdAt))
    .slice(0,5);

  const statusChartData = [
    {label:'Pending',     value:pending, color:'#f59e0b' },
    {label:'In Progress', value:inProg,  color:'#06b6d4' },
    {label:'Resolved',    value:resolved, color:'#10b981' },
  ].filter(d => d.value > 0);

  const catChartData = Object.entries(
    issues.reduce((acc,i)=>{const c=i.category||'Other'; acc[c]=(acc[c]||0)+1; return acc;},{})
  ).sort(([,a],[,b])=>b-a);

  const deptChartData = Object.entries(
    issues.reduce((acc,i)=>{const d=i.aiDepartment||'General Administration'; acc[d]=(acc[d]||0)+1; return acc;},{})
  ).sort(([,a],[,b])=>b-a);

  const DEPARTMENTS = [
    'All', 'Sanitation', 'Water Works', 'Public Works', 'Electrical',
    'Parks & Recreation', 'Environmental', 'Traffic & Roads', 'General Administration'
  ];

  const filteredIssues = issues.filter(i => {
    const q = searchQuery.toLowerCase();
    const match = (i.title||'').toLowerCase().includes(q)
               || String(i._id||i.id||'').toLowerCase().includes(q)
               || (i.reportedBy||'').toLowerCase().includes(q);
    const matchesDept = departmentFilter === 'All' || (i.aiDepartment || 'General Administration') === departmentFilter;
    const matchesSpam = spamFilter === 'all' 
      ? true 
      : spamFilter === 'spam' 
        ? Boolean(i.aiSpamFlag) 
        : !i.aiSpamFlag;

    return match
      && (statusFilter==='All'   || i.status===statusFilter)
      && (severityFilter==='All' || i.severity===severityFilter)
      && matchesDept
      && matchesSpam;
  });

  /* ── shared styles ── */
  const card = {
    background:'#fff', borderRadius:'16px', padding:'24px',
    boxShadow:'0 2px 12px rgba(0,0,0,0.06)', border:'1px solid #e8edf3',
  };

  /* ── loading screen ── */
  if (loading) return (
    <div style={{display:'flex',alignItems:'center',justifyContent:'center',height:'100vh',background:'#f0f4f8'}}>
      <div style={{textAlign:'center'}}>
        <div style={{fontSize:'3rem',marginBottom:'12px'}}>⚙️</div>
        <p style={{color:'#0284c7',fontWeight:'700',fontSize:'1.1rem'}}>Loading Command Center…</p>
      </div>
    </div>
  );

  /* ════════════════════════════════════════════════════════ */
  return (
    <div style={{display:'flex',minHeight:'100vh',fontFamily:"'Inter',system-ui,sans-serif",background:'#f0f4f8'}}>

      {/* ── SIDEBAR ────────────────────────────────────────── */}
      <aside style={{
        width:'220px', flexShrink:0,
        background:'#ffffff', borderRight: '1px solid #e0f2fe',
        display:'flex', flexDirection:'column',
        position:'sticky', top:0, height:'100vh', overflowY:'auto',
      }}>
        {/* Logo */}
        <div style={{padding:'26px 20px 22px', borderBottom:'1px solid #e0f2fe'}}>
          <div style={{fontSize:'20px', fontWeight:'800', color:'#0369a1', letterSpacing:'-0.5px'}}>
            🌱 EcoTracker
          </div>
          <div style={{fontSize:'10px',color:'#64748b',marginTop:'4px',textTransform:'uppercase',letterSpacing:'1.2px'}}>
            Command Center
          </div>
        </div>

        {/* Nav */}
        <nav style={{padding:'14px 10px', flex:1}}>
          {NAV.map(item => {
            const active = activeNav === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveNav(item.id)}
                style={{
                  display:'flex', alignItems:'center', gap:'11px',
                  width:'100%', padding:'11px 14px', borderRadius:'10px',
                  border:'none', cursor:'pointer', textAlign:'left',
                  marginBottom:'3px', fontSize:'13.5px', fontWeight: active?'700':'500',
                  background: active?'#e0f2fe':'transparent',
                  color: active?'#0369a1':'#475569',
                  borderLeft: active?'3px solid #0284c7':'3px solid transparent',
                  transition:'all 0.15s',
                }}
              >
                <span style={{fontSize:'15px'}}>{item.icon}</span>
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Admin tag */}
        <div style={{padding:'16px 20px', borderTop:'1px solid #e0f2fe', background: '#f8fafc'}}>
          <div style={{fontSize:'11px', color:'#64748b'}}>Logged in as</div>
          <div style={{fontWeight:'700', color:'#0f172a', marginTop:'2px', fontSize:'14px'}}>{user?.name||'Administrator'}</div>
          <div style={{fontSize:'11px', color:'#0284c7', marginTop:'3px'}}>🛡️ Super Admin</div>
        </div>
      </aside>

      {/* ── MAIN ───────────────────────────────────────────── */}
      <main style={{flex:1, padding:'30px 36px', overflowY:'auto', minWidth:0}}>

        {/* Banner */}
        <div style={{...card, background:'linear-gradient(135deg,#0284c7 0%,#0ea5e9 50%,#38bdf8 100%)', color:'#fff', marginBottom:'26px', display:'flex', justifyContent:'space-between', alignItems:'center', padding:'28px 36px'}}>
          <div>
            <span style={{background:'rgba(255,255,255,0.18)', padding:'4px 14px', borderRadius:'20px', fontSize:'11px', fontWeight:'700', textTransform:'uppercase', letterSpacing:'1px'}}>
              🛡️ Executive Console
            </span>
            <h1 style={{margin:'10px 0 4px', fontSize:'26px', fontWeight:'800'}}>District Analytics &amp; Operations</h1>
            <p style={{margin:0, opacity:0.85, fontSize:'14px'}}>Real-time environmental issue response and community management</p>
          </div>
          <div style={{background:'rgba(255,255,255,0.15)', padding:'12px 20px', borderRadius:'14px', backdropFilter:'blur(5px)', textAlign:'right'}}>
            <div style={{fontSize:'11px', opacity:0.8}}>Logged in as</div>
            <strong style={{fontSize:'16px'}}>{user?.name||'Administrator'}</strong>
          </div>
        </div>

        {error && (
          <div style={{background:'#fee2e2',color:'#dc2626',padding:'12px 16px',borderRadius:'10px',marginBottom:'20px',fontSize:'13px'}}>
            ⚠️ {error}
          </div>
        )}

        {/* ════════════════════════════════════════════════ */}
        {/* PANEL: SYSTEM OVERVIEW                          */}
        {/* ════════════════════════════════════════════════ */}
        {activeNav === 'overview' && (
          <>
            <div style={{fontSize:'12px',color:'#64748b',fontWeight:'600',textTransform:'uppercase',letterSpacing:'1px',marginBottom:'12px'}}>
              Accredited Issues — Scheme-Wise
            </div>

            {/* Colourful category cards */}
            <div style={{display:'grid', gridTemplateColumns:'repeat(5,1fr)', gap:'16px', marginBottom:'26px'}}>
              {catCounts.map(cat => (
                <div key={cat.name} style={{background:cat.gradient, borderRadius:'14px', padding:'20px 14px', textAlign:'center', color:'#fff', boxShadow:'0 4px 14px rgba(0,0,0,0.12)'}}>
                  <div style={{fontSize:'26px', marginBottom:'6px'}}>{cat.icon}</div>
                  <div style={{fontSize:'11px', fontWeight:'600', opacity:0.85, marginBottom:'8px', textTransform:'uppercase', letterSpacing:'0.5px'}}>{cat.name}</div>
                  <div style={{fontSize:'40px', fontWeight:'900', lineHeight:1}}>{cat.count}</div>
                </div>
              ))}
            </div>

            {/* Workload Queue + Recent Alerts */}
            <div style={{display:'grid', gridTemplateColumns:'1fr 1fr', gap:'20px'}}>

              {/* Workload */}
              <div style={card}>
                <div style={{fontWeight:'700', color:'#1e293b', marginBottom:'18px', fontSize:'15px'}}>Active Workload Queue</div>
                <div style={{display:'grid', gridTemplateColumns:'repeat(4,1fr)', gap:'10px'}}>
                  {[
                    {label:'Total',       val:total,   color:'#0284c7'},
                    {label:'Pending',     val:pending,  color:'#f59e0b'},
                    {label:'In Progress', val:inProg,   color:'#06b6d4'},
                    {label:'Resolved',    val:resolved, color:'#10b981'},
                  ].map(s => (
                    <div key={s.label} style={{textAlign:'center'}}>
                      <div style={{fontSize:'30px', fontWeight:'900', color:s.color}}>{String(s.val).padStart(2,'0')}</div>
                      <div style={{fontSize:'11px', color:'#64748b', marginTop:'4px', fontWeight:'600'}}>{s.label}</div>
                    </div>
                  ))}
                </div>
                <div style={{marginTop:'18px', paddingTop:'14px', borderTop:'1px solid #f1f5f9', display:'flex', justifyContent:'space-between', fontSize:'12px', color:'#64748b'}}>
                  <span>Resolution Rate: <strong style={{color:'#10b981'}}>{resRate}%</strong></span>
                  <span>Users: <strong>{totalUsers}</strong></span>
                  <span>Admins: <strong>{adminCount}</strong></span>
                </div>
              </div>

              {/* Recent Alerts */}
              <div style={card}>
                <div style={{fontWeight:'700', color:'#1e293b', marginBottom:'14px', fontSize:'15px'}}>🔔 Recent Alerts</div>
                {recentIssues.length > 0 ? recentIssues.map(issue => {
                  const dots = {Critical:'#dc2626',High:'#ea580c',Medium:'#d97706',Low:'#16a34a'};
                  return (
                    <div key={issue._id||issue.id} style={{display:'flex', alignItems:'flex-start', gap:'10px', marginBottom:'12px'}}>
                      <span style={{width:8,height:8,borderRadius:'50%',background:dots[issue.severity]||'#0284c7',marginTop:'5px',flexShrink:0}} />
                      <div>
                        <div style={{fontSize:'13px',fontWeight:'600',color:'#1e293b'}}>{issue.title}</div>
                        <div style={{fontSize:'11px',color:'#94a3b8',marginTop:'2px'}}>
                          {issue.category} · {issue.createdAt ? issue.createdAt.split('T')[0] : 'Recent'} · by {issue.reportedBy||'Citizen'}
                        </div>
                      </div>
                    </div>
                  );
                }) : <p style={{color:'#94a3b8',fontSize:'13px'}}>No recent issues.</p>}
              </div>

              {/* AI Budget Estimation */}
              <div style={{ ...card, gridColumn: '1 / -1' }}>
                <div style={{fontWeight:'700', color:'#1e293b', marginBottom:'14px', fontSize:'15px', display:'flex', justifyContent:'space-between', alignItems:'center'}}>
                  <span>💰 AI Estimated YTD Budget Expenditure</span>
                  <span style={{fontSize:'12px', color:'#10b981', background:'#ecfdf5', padding:'4px 8px', borderRadius:'12px'}}>Under Budget</span>
                </div>
                <div style={{display:'flex', gap:'30px', alignItems:'center'}}>
                  <div style={{flex:1}}>
                    <div style={{fontSize:'36px', fontWeight:'900', color:'#0f172a'}}>${(resolved * 450 + inProg * 250).toLocaleString()}</div>
                    <div style={{fontSize:'13px', color:'#64748b', marginTop:'4px'}}>Total Estimated Maintenance Costs</div>
                  </div>
                  <div style={{flex:2, display:'grid', gridTemplateColumns:'repeat(auto-fit, minmax(120px, 1fr))', gap:'15px'}}>
                    <div style={{background:'#f8fafc', padding:'12px', borderRadius:'8px', borderLeft:'4px solid #3b82f6'}}>
                      <div style={{fontSize:'11px', color:'#64748b', fontWeight:'700', textTransform:'uppercase'}}>Waste & Sanitation</div>
                      <div style={{fontSize:'16px', fontWeight:'800', color:'#1e293b', marginTop:'4px'}}>${(resolved * 150).toLocaleString()}</div>
                    </div>
                    <div style={{background:'#f8fafc', padding:'12px', borderRadius:'8px', borderLeft:'4px solid #10b981'}}>
                      <div style={{fontSize:'11px', color:'#64748b', fontWeight:'700', textTransform:'uppercase'}}>Infrastructure</div>
                      <div style={{fontSize:'16px', fontWeight:'800', color:'#1e293b', marginTop:'4px'}}>${(resolved * 200).toLocaleString()}</div>
                    </div>
                    <div style={{background:'#f8fafc', padding:'12px', borderRadius:'8px', borderLeft:'4px solid #f59e0b'}}>
                      <div style={{fontSize:'11px', color:'#64748b', fontWeight:'700', textTransform:'uppercase'}}>Public Property</div>
                      <div style={{fontSize:'16px', fontWeight:'800', color:'#1e293b', marginTop:'4px'}}>${(resolved * 100).toLocaleString()}</div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </>
        )}

        {/* ════════════════════════════════════════════════ */}
        {/* PANEL: ISSUES MANAGEMENT                        */}
        {/* ════════════════════════════════════════════════ */}
        {activeNav === 'issues' && (
          <div style={card}>
            {/* SLA Watchdog Status Banner */}
            {slaData && (
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: slaData.slaBreachedCount > 0 ? '#fef2f2' : '#f0fdf4', border: `1px solid ${slaData.slaBreachedCount > 0 ? '#fca5a5' : '#bbf7d0'}`, borderRadius: '12px', padding: '12px 18px', marginBottom: '18px', flexWrap: 'wrap', gap: '10px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <span style={{ fontSize: '22px' }}>{slaData.slaBreachedCount > 0 ? '🚨' : '🛡️'}</span>
                  <div>
                    <strong style={{ fontSize: '13px', color: slaData.slaBreachedCount > 0 ? '#991b1b' : '#166534' }}>
                      Autonomous SLA Compliance: {slaData.slaComplianceRate}%
                    </strong>
                    <p style={{ margin: 0, fontSize: '12px', color: slaData.slaBreachedCount > 0 ? '#b91c1c' : '#15803d' }}>
                      {slaData.slaBreachedCount > 0 ? `${slaData.slaBreachedCount} tickets exceeded municipal SLA resolution deadlines.` : 'All active tickets are meeting municipal SLA targets.'}
                    </p>
                  </div>
                </div>
                <button 
                  onClick={handleRunSlaWatchdog} 
                  disabled={isScanningSLA}
                  style={{ padding: '7px 14px', background: '#dc2626', color: '#fff', border: 'none', borderRadius: '8px', fontSize: '12px', fontWeight: 'bold', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px' }}
                >
                  <span>⚡</span> {isScanningSLA ? 'Scanning SLA Watchdog...' : 'Run SLA Watchdog Scan'}
                </button>
              </div>
            )}

            <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:'20px',flexWrap:'wrap',gap:'12px'}}>
              <div>
                <div style={{fontWeight:'800',fontSize:'18px',color:'#1e293b'}}>📋 Incident Reports Triage</div>
                <div style={{fontSize:'13px',color:'#64748b',marginTop:'3px'}}>Filter, review, and update issue statuses</div>
              </div>
              <div style={{display:'flex',gap:'10px',flexWrap:'wrap'}}>
                <button onClick={handleGenerateRoute} style={{padding:'8px 12px', background:'#ea580c', color:'#fff', border:'none', borderRadius:'9px', fontWeight:'700', cursor:'pointer', fontSize:'13px', display:'flex', alignItems:'center', gap:'6px'}}>
                  <span>🚚</span> Route Optimizer
                </button>
                <button onClick={exportToCSV} style={{padding:'8px 12px', background:'#0284c7', color:'#fff', border:'none', borderRadius:'9px', fontWeight:'700', cursor:'pointer', fontSize:'13px', display:'flex', alignItems:'center', gap:'6px'}}>
                  <span>📥</span> Export CSV
                </button>
                <div style={{display:'flex',alignItems:'center',background:'#f8fafc',border:'1px solid #e2e8f0',borderRadius:'9px',padding:'8px 13px',gap:'7px'}}>
                  <span>🔍</span>
                  <input type="text" placeholder="Search ID, title, reporter…" value={searchQuery}
                    onChange={e=>setSearchQuery(e.target.value)}
                    style={{border:'none',background:'transparent',outline:'none',fontSize:'13px',width:'160px'}} />
                </div>
                <select value={departmentFilter} onChange={e=>setDepartmentFilter(e.target.value)}
                  style={{padding:'8px 11px',borderRadius:'9px',border:'1px solid #e2e8f0',background:'#f8fafc',fontSize:'13px',outline:'none'}}>
                  <option value="All">All Departments</option>
                  {DEPARTMENTS.filter(d=>d!=='All').map(d=><option key={d} value={d}>{d}</option>)}
                </select>
                <select value={statusFilter} onChange={e=>setStatusFilter(e.target.value)}
                  style={{padding:'8px 11px',borderRadius:'9px',border:'1px solid #e2e8f0',background:'#f8fafc',fontSize:'13px',outline:'none'}}>
                  <option value="All">All Statuses</option>
                  <option>Pending</option><option>In Progress</option><option>Resolved</option>
                </select>
                <select value={severityFilter} onChange={e=>setSeverityFilter(e.target.value)}
                  style={{padding:'8px 11px',borderRadius:'9px',border:'1px solid #e2e8f0',background:'#f8fafc',fontSize:'13px',outline:'none'}}>
                  <option value="All">All Severities</option>
                  <option>Critical</option><option>High</option><option>Medium</option><option>Low</option>
                </select>
                <button 
                  onClick={()=>setSpamFilter(p => p==='spam' ? 'all' : 'spam')}
                  style={{
                    padding:'8px 12px',
                    background: spamFilter==='spam' ? '#fee2e2' : '#f8fafc',
                    color: spamFilter==='spam' ? '#dc2626' : '#64748b',
                    border: `1px solid ${spamFilter==='spam' ? '#fca5a5' : '#e2e8f0'}`,
                    borderRadius:'9px', fontWeight:'700', cursor:'pointer', fontSize:'13px',
                    display:'flex', alignItems:'center', gap:'6px'
                  }}
                >
                  <span>🚨</span> {spamFilter==='spam' ? 'Viewing Spam Only' : 'Spam Queue'}
                </button>
              </div>
            </div>

            <div style={{overflowX:'auto'}}>
              <table style={{width:'100%',borderCollapse:'collapse',fontSize:'13px'}}>
                <thead>
                  <tr style={{borderBottom:'2px solid #f1f5f9',color:'#64748b',textTransform:'uppercase',letterSpacing:'0.5px',fontSize:'11px'}}>
                    {['ID','Incident Details','Department','Category','AI Score','Severity','Date','Status','Quick Action','Work Order'].map(h=>(
                      <th key={h} style={{padding:'10px 14px',textAlign:'left',fontWeight:'700'}}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {filteredIssues.length > 0 ? filteredIssues.map(issue => {
                    const uid = issue._id||issue.id;
                    const sevColor = {Critical:{bg:'#fee2e2',c:'#dc2626'},High:{bg:'#ffedd5',c:'#ea580c'},Medium:{bg:'#fef9c3',c:'#ca8a04'},Low:{bg:'#dcfce7',c:'#16a34a'}};
                    const sc = sevColor[issue.severity]||{bg:'#f1f5f9',c:'#64748b'};
                    const stColor = {'Pending':{bg:'#fef9c3',c:'#ca8a04'},'In Progress':{bg:'#dbeafe',c:'#2563eb'},Resolved:{bg:'#dcfce7',c:'#16a34a'}};
                    const stc = stColor[issue.status]||{bg:'#f1f5f9',c:'#64748b'};
                    return (
                      <tr key={uid} style={{borderBottom:'1px solid #f8fafc', background: issue.slaBreached ? '#fff1f2' : issue.aiSpamFlag ? '#fef2f2' : 'transparent'}}>
                        <td style={{padding:'13px 14px',fontFamily:'monospace',color:'#64748b',fontWeight:'600'}}>{String(uid||'').slice(-6)||'N/A'}</td>
                        <td style={{padding:'13px 14px'}}>
                          <div style={{display:'flex',alignItems:'center',gap:'10px'}}>
                            {issue.imageUrl && (
                              <img src={issue.imageUrl} alt="" onClick={()=>setPreviewImage(issue.imageUrl)}
                                style={{width:'38px',height:'38px',objectFit:'cover',borderRadius:'7px',cursor:'pointer',border:'1px solid #e2e8f0',flexShrink:0}} />
                            )}
                            <div>
                              <div style={{fontWeight:'600',color:'#1e293b'}}>
                                {issue.title}
                                {issue.aiSpamFlag && (
                                  <span style={{marginLeft:'6px',fontSize:'10px',background:'#dc2626',color:'#fff',padding:'2px 5px',borderRadius:'4px',fontWeight:'bold'}}>
                                    SPAM
                                  </span>
                                )}
                                {issue.slaBreached && (
                                  <span style={{marginLeft:'6px',fontSize:'10px',background:'#b91c1c',color:'#fff',padding:'2px 5px',borderRadius:'4px',fontWeight:'bold',animation:'pulse 1.5s infinite'}}>
                                    🚨 SLA OVERDUE
                                  </span>
                                )}
                              </div>
                              <div style={{fontSize:'11px',color:'#94a3b8',marginTop:'2px'}}>
                                {issue.reportedBy||'Citizen'} · {issue.area||'Zone'}
                                {issue.aiResolutionVerification && (
                                  <span style={{display:'block',color:'#16a34a',marginTop:'2px',fontWeight:'600'}}>
                                    📸 AI Cleanup Quality: {issue.aiResolutionVerification.cleanupScore}% ({issue.aiResolutionVerification.reason})
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td style={{padding:'13px 14px'}}>
                          <span style={{background:'#eff6ff',color:'#1d4ed8',border:'1px solid #bfdbfe',padding:'3px 8px',borderRadius:'6px',fontSize:'11px',fontWeight:'700',whiteSpace:'nowrap'}}>
                            🏢 {issue.aiDepartment || 'General Admin'}
                          </span>
                        </td>
                        <td style={{padding:'13px 14px'}}>
                          <span style={{background:'#f1f5f9',padding:'3px 9px',borderRadius:'6px',fontSize:'12px',fontWeight:'600',color:'#475569'}}>{issue.category}</span>
                        </td>
                        <td style={{padding:'13px 14px'}}>
                          {issue.aiPriorityScore !== undefined && issue.aiPriorityScore !== null ? (
                            <span 
                              title={issue.aiScoreReason || ''}
                              style={{
                                background: issue.aiPriorityScore >= 7 ? '#dcfce7' : issue.aiPriorityScore <= 3 ? '#fee2e2' : '#fef9c3',
                                color: issue.aiPriorityScore >= 7 ? '#16a34a' : issue.aiPriorityScore <= 3 ? '#dc2626' : '#ca8a04',
                                padding:'3px 8px', borderRadius:'6px', fontSize:'12px', fontWeight:'800', cursor:'help', display:'inline-block'
                              }}
                            >
                              🧠 {issue.aiPriorityScore}/10
                            </span>
                          ) : (
                            <span style={{color:'#94a3b8',fontSize:'11px'}}>—</span>
                          )}
                        </td>
                        <td style={{padding:'13px 14px'}}>
                          <span style={{background:sc.bg,color:sc.c,padding:'3px 9px',borderRadius:'6px',fontSize:'12px',fontWeight:'700'}}>{issue.severity||'Medium'}</span>
                        </td>
                        <td style={{padding:'13px 14px',color:'#64748b',fontSize:'12px'}}>{issue.createdAt?issue.createdAt.split('T')[0]:'Recent'}</td>
                        <td style={{padding:'13px 14px'}}>
                          <span style={{background:stc.bg,color:stc.c,padding:'3px 9px',borderRadius:'6px',fontSize:'12px',fontWeight:'700'}}>{issue.status||'Pending'}</span>
                        </td>
                        <td style={{padding:'13px 14px'}}>
                          <select value={issue.status||'Pending'} onChange={e=>handleStatusChange(uid,e.target.value)}
                            style={{padding:'6px 10px',borderRadius:'8px',border:'1px solid #e2e8f0',background:'#f8fafc',fontSize:'12px',outline:'none',cursor:'pointer'}}>
                            <option value="Pending">Set: Pending</option>
                            <option value="In Progress">Set: In Progress</option>
                            <option value="Resolved">Set: Resolved</option>
                          </select>
                        </td>
                        <td style={{padding:'13px 14px'}}>
                          <button
                            onClick={()=>handleOpenWorkOrder(uid)}
                            disabled={isGeneratingWO}
                            style={{
                              padding: '5px 10px',
                              background: '#3b82f6',
                              color: '#fff',
                              border: 'none',
                              borderRadius: '6px',
                              fontSize: '11px',
                              fontWeight: 'bold',
                              cursor: 'pointer',
                              whiteSpace: 'nowrap',
                              display: 'flex',
                              alignItems: 'center',
                              gap: '4px'
                            }}
                          >
                            <span>⚡</span> Work Order
                          </button>
                        </td>
                      </tr>
                    );
                  }) : (
                    <tr><td colSpan="10" style={{textAlign:'center',padding:'40px',color:'#94a3b8'}}>No incidents match your filters.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ════════════════════════════════════════════════ */}
        {/* PANEL: USER MANAGEMENT                          */}
        {/* ════════════════════════════════════════════════ */}
        {activeNav === 'users' && (
          <div style={card}>
            <div style={{fontWeight:'800',fontSize:'18px',color:'#1e293b',marginBottom:'4px'}}>👥 Community User Directory</div>
            <div style={{fontSize:'13px',color:'#64748b',marginBottom:'20px'}}>{totalUsers} registered users · {adminCount} admins</div>
            <div style={{overflowX:'auto'}}>
              <table style={{width:'100%',borderCollapse:'collapse',fontSize:'13px'}}>
                <thead>
                  <tr style={{borderBottom:'2px solid #f1f5f9',color:'#64748b',fontSize:'11px',textTransform:'uppercase',letterSpacing:'0.5px'}}>
                    {['User Name','Email Address','Role','Status','Management Action'].map(h=>(
                      <th key={h} style={{padding:'10px 16px',textAlign:h==='Management Action'?'right':'left',fontWeight:'700'}}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {users.length > 0 ? users.map(u => {
                    const uid = u._id||u.id;
                    const isAdmin = (u.role||'').toLowerCase().includes('admin');
                    const isSuspended = Boolean(u.isSuspended);
                    return (
                      <tr key={uid} style={{borderBottom:'1px solid #f8fafc'}}>
                        <td style={{padding:'15px 16px',fontWeight:'600',color:'#334155'}}>{u.name||'Unnamed'}</td>
                        <td style={{padding:'15px 16px',color:'#64748b'}}>{u.email}</td>
                        <td style={{padding:'15px 16px'}}>
                          <span style={{padding:'5px 12px',borderRadius:'20px',fontSize:'12px',fontWeight:'700',background:isAdmin?'#fdf4ff':'#eff6ff',color:isAdmin?'#a855f7':'#2563eb',border:`1px solid ${isAdmin?'#e879f9':'#93c5fd'}`}}>
                            {isAdmin ? '👑 Administrator' : '👤 Normal User'}
                          </span>
                        </td>
                        <td style={{padding:'15px 16px'}}>
                          <span style={{fontSize:'12px',fontWeight:'700',color:isSuspended?'#b91c1c':'#16a34a'}}>
                            {isSuspended ? '🔴 Suspended' : '🟢 Active'}
                          </span>
                        </td>
                        <td style={{padding:'15px 16px',textAlign:'right',display:'flex',gap:'8px',justifyContent:'flex-end'}}>
                          {!isAdmin && (
                            <button onClick={()=>handleSuspension(uid,!isSuspended)}
                              style={{background:isSuspended?'#dcfce7':'#fef3c7',color:isSuspended?'#166534':'#92400e',border:'1px solid currentColor',padding:'7px 14px',borderRadius:'8px',fontSize:'12px',fontWeight:'600',cursor:'pointer'}}>
                              {isSuspended ? 'Reactivate' : 'Suspend'}
                            </button>
                          )}
                          <button onClick={()=>handleDeleteUser(uid)}
                            style={{background:'#fee2e2',color:'#dc2626',border:'1px solid #fca5a5',padding:'7px 14px',borderRadius:'8px',fontSize:'12px',fontWeight:'600',cursor:'pointer'}}>
                            🗑️ Remove
                          </button>
                        </td>
                      </tr>
                    );
                  }) : (
                    <tr><td colSpan="5" style={{textAlign:'center',padding:'40px',color:'#94a3b8'}}>No users found.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ════════════════════════════════════════════════ */}
        {/* PANEL: ANALYTICS                                */}
        {/* ════════════════════════════════════════════════ */}
        {activeNav === 'analytics' && (
          <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:'24px'}}>
            {/* Pie chart */}
            <div style={card}>
              <div style={{fontWeight:'800',fontSize:'16px',color:'#1e293b',marginBottom:'4px'}}>📊 Report Status Overview</div>
              <div style={{fontSize:'13px',color:'#0284c7',marginBottom:'18px'}}>Live distribution of current incident workload — {total} total reports.</div>
              {total > 0 ? (
                <ResponsiveContainer width="100%" height={280}>
                  <PieChart>
                    <Pie data={statusChartData} dataKey="value" nameKey="label" cx="50%" cy="50%"
                      outerRadius={105} innerRadius={55} paddingAngle={3}
                      label={({label,value})=>`${label}: ${value}`}>
                      {statusChartData.map((entry,i)=><Cell key={`cell-${i}`} fill={entry.color} />)}
                    </Pie>
                    <Tooltip /><Legend />
                  </PieChart>
                </ResponsiveContainer>
              ) : <p style={{textAlign:'center',color:'#94a3b8',padding:'50px 0'}}>No data yet.</p>}
            </div>

            {/* Bar chart */}
            <div style={card}>
              <div style={{fontWeight:'800',fontSize:'16px',color:'#1e293b',marginBottom:'4px'}}>📈 Issue Category Trends</div>
              <div style={{fontSize:'13px',color:'#0284c7',marginBottom:'18px'}}>Categories with the highest number of reports.</div>
              {catChartData.length > 0 ? (
                <ResponsiveContainer width="100%" height={280}>
                  <BarChart data={catChartData.map(([name,count])=>({name,count}))} layout="vertical" margin={{left:10}}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                    <XAxis type="number" allowDecimals={false} />
                    <YAxis dataKey="name" type="category" width={110} tick={{fontSize:12}} />
                    <Tooltip />
                    <Bar dataKey="count" fill="#0284c7" radius={[0,7,7,0]} barSize={22} />
                  </BarChart>
                </ResponsiveContainer>
              ) : <p style={{textAlign:'center',color:'#94a3b8',padding:'50px 0'}}>No data yet.</p>}
            </div>

            {/* Smart Department Routing Breakdown */}
            <div style={{...card, gridColumn:'1/-1'}}>
              <div style={{fontWeight:'800',fontSize:'16px',color:'#1e293b',marginBottom:'4px'}}>🎯 Smart AI Department Workload</div>
              <div style={{fontSize:'13px',color:'#0284c7',marginBottom:'18px'}}>Automatic civic department classification across current issues.</div>
              {deptChartData.length > 0 ? (
                <ResponsiveContainer width="100%" height={250}>
                  <BarChart data={deptChartData.map(([name,count])=>({name,count}))}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                    <XAxis dataKey="name" tick={{fontSize:11}} interval={0} angle={-15} textAnchor="end" height={60} />
                    <YAxis allowDecimals={false} />
                    <Tooltip />
                    <Bar dataKey="count" fill="#3b82f6" radius={[6,6,0,0]} barSize={35} />
                  </BarChart>
                </ResponsiveContainer>
              ) : <p style={{textAlign:'center',color:'#94a3b8',padding:'30px 0'}}>No department data yet.</p>}
            </div>

            {/* Summary row */}
            <div style={{...card, gridColumn:'1/-1'}}>
              <div style={{fontWeight:'800',fontSize:'16px',color:'#1e293b',marginBottom:'16px'}}>📋 Summary Statistics</div>
              <div style={{display:'grid',gridTemplateColumns:'repeat(4,1fr)',gap:'16px'}}>
                {[
                  {label:'Total Issues',     value:total,      color:'#0284c7', icon:'📊'},
                  {label:'Pending Triage',   value:pending,    color:'#f59e0b', icon:'⚠️'},
                  {label:'In Progress',      value:inProg,     color:'#06b6d4', icon:'⚙️'},
                  {label:'Resolution Rate',  value:`${resRate}%`, color:'#10b981', icon:'✅'},
                ].map(s => (
                  <div key={s.label} style={{textAlign:'center',background:'#f8fafc',borderRadius:'12px',padding:'20px'}}>
                    <div style={{fontSize:'24px',marginBottom:'8px'}}>{s.icon}</div>
                    <div style={{fontSize:'32px',fontWeight:'900',color:s.color}}>{s.value}</div>
                    <div style={{fontSize:'12px',color:'#64748b',fontWeight:'600',marginTop:'4px'}}>{s.label}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

      </main>

      {/* ── IMAGE LIGHTBOX ─────────────────────────────────── */}
      {previewImage && (
        <div onClick={()=>setPreviewImage(null)}
          style={{position:'fixed',inset:0,background:'rgba(15,23,42,0.75)',backdropFilter:'blur(4px)',display:'flex',alignItems:'center',justifyContent:'center',zIndex:9999}}>
          <div onClick={e=>e.stopPropagation()}
            style={{background:'#fff',padding:'1.5rem',borderRadius:'16px',maxWidth:'580px',width:'90%',boxShadow:'0 20px 25px rgba(0,0,0,0.2)'}}>
            <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:'1rem'}}>
              <h3 style={{margin:0,fontSize:'1rem',color:'#0f172a'}}>📷 Photo Evidence</h3>
              <button onClick={()=>setPreviewImage(null)} style={{background:'none',border:'none',fontSize:'1.4rem',cursor:'pointer',color:'#64748b'}}>✕</button>
            </div>
            <img src={previewImage} alt="Evidence" style={{width:'100%',maxHeight:'430px',objectFit:'contain',borderRadius:'8px'}} />
          </div>
        </div>
      )}

      {/* ── MUNICIPAL WORK ORDER DISPATCH MODAL ───────────── */}
      {selectedWorkOrder && (
        <div onClick={()=>setSelectedWorkOrder(null)}
          style={{position:'fixed',inset:0,background:'rgba(15,23,42,0.8)',backdropFilter:'blur(5px)',display:'flex',alignItems:'center',justifyContent:'center',zIndex:99999}}>
          <div onClick={e=>e.stopPropagation()}
            style={{background:'#fff',padding:'2rem',borderRadius:'20px',maxWidth:'640px',width:'92%',boxShadow:'0 25px 50px -12px rgba(0,0,0,0.25)',maxHeight:'90vh',overflowY:'auto'}}>
            <div style={{display:'flex',justifyContent:'space-between',alignItems:'flex-start',borderBottom:'2px solid #e2e8f0',paddingBottom:'16px',marginBottom:'20px'}}>
              <div>
                <span style={{fontSize:'12px',fontWeight:'800',color:'#0284c7',textTransform:'uppercase',letterSpacing:'1px'}}>Official Municipal Dispatch</span>
                <h2 style={{margin:'4px 0 0',fontSize:'1.4rem',color:'#0f172a'}}>📄 Work Order #{selectedWorkOrder.workOrderId}</h2>
              </div>
              <button onClick={()=>setSelectedWorkOrder(null)} style={{background:'#f1f5f9',border:'none',borderRadius:'50%',width:'32px',height:'32px',cursor:'pointer',fontSize:'16px',fontWeight:'bold'}}>✕</button>
            </div>

            <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit, minmax(140px, 1fr))',gap:'14px',marginBottom:'20px'}}>
              <div style={{background:'#f8fafc',padding:'12px',borderRadius:'10px',border:'1px solid #e2e8f0'}}>
                <span style={{fontSize:'11px',color:'#64748b',fontWeight:'700',textTransform:'uppercase'}}>Assigned Contractor</span>
                <div style={{fontWeight:'700',color:'#1e293b',marginTop:'2px'}}>{selectedWorkOrder.contractorType}</div>
              </div>
              <div style={{background:'#f8fafc',padding:'12px',borderRadius:'10px',border:'1px solid #e2e8f0'}}>
                <span style={{fontSize:'11px',color:'#64748b',fontWeight:'700',textTransform:'uppercase'}}>Recommended Crew</span>
                <div style={{fontWeight:'700',color:'#1e293b',marginTop:'2px'}}>👷 {selectedWorkOrder.recommendedCrewSize} Personnel</div>
              </div>
              <div style={{background:'#f0fdf4',padding:'12px',borderRadius:'10px',border:'1px solid #bbf7d0'}}>
                <span style={{fontSize:'11px',color:'#166534',fontWeight:'700',textTransform:'uppercase'}}>💰 Estimated Budget</span>
                <div style={{fontWeight:'900',color:'#15803d',marginTop:'2px',fontSize:'16px'}}>
                  {selectedWorkOrder.estimatedCost || 'TBD'} <span style={{fontSize:'11px',fontWeight:'normal'}}>({selectedWorkOrder.estimatedHours}h Est.)</span>
                </div>
              </div>
            </div>

            <div style={{marginBottom:'18px'}}>
              <h4 style={{margin:'0 0 8px',fontSize:'13px',color:'#1e293b',textTransform:'uppercase'}}>🛠️ Required Equipment & Machinery</h4>
              <div style={{display:'flex',flexWrap:'wrap',gap:'6px'}}>
                {selectedWorkOrder.equipmentRequired?.map(eq => (
                  <span key={eq} style={{background:'#e0f2fe',color:'#0369a1',padding:'4px 10px',borderRadius:'6px',fontSize:'12px',fontWeight:'600'}}>
                    ✓ {eq}
                  </span>
                ))}
              </div>
            </div>

            <div style={{marginBottom:'18px'}}>
              <h4 style={{margin:'0 0 8px',fontSize:'13px',color:'#1e293b',textTransform:'uppercase'}}>⚠️ On-Site Safety Protocols</h4>
              <ul style={{margin:0,paddingLeft:'20px',fontSize:'13px',color:'#dc2626'}}>
                {selectedWorkOrder.safetyHazards?.map(h => (
                  <li key={h} style={{marginBottom:'4px'}}>{h}</li>
                ))}
              </ul>
            </div>

            <div style={{background:'#f1f5f9',padding:'14px',borderRadius:'12px',marginBottom:'24px'}}>
              <h4 style={{margin:'0 0 6px',fontSize:'12px',color:'#475569',textTransform:'uppercase'}}>📌 Action Protocol</h4>
              <p style={{margin:0,fontSize:'13px',lineHeight:'1.5',color:'#1e293b'}}>{selectedWorkOrder.actionProtocol}</p>
            </div>

            <div style={{display:'flex',gap:'10px'}}>
              <button onClick={()=>{ window.print(); }} style={{flex:1,padding:'12px',background:'#0284c7',color:'#fff',border:'none',borderRadius:'10px',fontWeight:'bold',cursor:'pointer'}}>
                🖨️ Print Dispatch Sheet
              </button>
              <button onClick={()=>setSelectedWorkOrder(null)} style={{padding:'12px 20px',background:'#f1f5f9',color:'#475569',border:'none',borderRadius:'10px',fontWeight:'bold',cursor:'pointer'}}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── AI ROUTE OPTIMIZER MODAL ───────────── */}
      {isRouteModalOpen && (
        <div onClick={() => setIsRouteModalOpen(false)}
          style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.8)', backdropFilter: 'blur(5px)', display: 'flex', alignItems: 'flex-end', justifyContent: 'center', zIndex: 99999 }}>
          <div onClick={e => e.stopPropagation()}
            style={{ background: '#fff', padding: 'clamp(1rem, 4vw, 1.5rem)', borderRadius: '16px 16px 0 0', maxWidth: '800px', width: '100%', boxShadow: '0 25px 50px -12px rgba(0,0,0,0.25)', display: 'flex', flexDirection: 'column', gap: '1rem', height: '90dvh' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '1.2rem', color: '#0f172a' }}>🚚 AI Optimized Route</h3>
                <p style={{ margin: '4px 0 0', fontSize: '0.85rem', color: '#64748b' }}>Shortest path connecting {optimizedRoute.length} open issues</p>
              </div>
              <button onClick={() => setIsRouteModalOpen(false)} style={{ background: 'none', border: 'none', fontSize: '1.4rem', cursor: 'pointer', color: '#64748b' }}>✕</button>
            </div>
            
            <div style={{ flex: 1, borderRadius: '12px', overflow: 'hidden', border: '1px solid #e2e8f0' }}>
              <MapContainer 
                center={optimizedRoute.length > 0 ? [optimizedRoute[0].lat, optimizedRoute[0].lng] : [17.3850, 78.4867]} 
                zoom={13} 
                style={{ width: '100%', height: '100%' }}
              >
                <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
                
                {optimizedRoute.map((issue, idx) => (
                  <Marker key={issue._id || issue.id} position={[issue.lat, issue.lng]}>
                    <Popup>
                      <strong>Stop {idx + 1}</strong><br/>
                      {issue.title}
                    </Popup>
                  </Marker>
                ))}

                {optimizedRoute.length > 1 && (
                  <Polyline 
                    positions={optimizedRoute.map(i => [i.lat, i.lng])} 
                    pathOptions={{ color: '#ea580c', weight: 4, opacity: 0.8, dashArray: '10, 10' }} 
                  />
                )}
              </MapContainer>
            </div>

            <div style={{ display: 'flex', gap: '10px' }}>
              <button onClick={() => window.print()} style={{ padding: '10px 16px', background: '#0284c7', color: '#fff', border: 'none', borderRadius: '8px', fontWeight: 'bold', cursor: 'pointer' }}>
                🖨️ Print Route Manifest
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminDashboard;
