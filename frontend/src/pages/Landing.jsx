import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/useAuth';
import { issueService } from '../services/issueService';

/* ─── Animated Number Ticker ─────────────────────────────────────── */
const NumberTicker = ({ target, suffix = '', duration = 1200 }) => {
  const [count, setCount] = useState(Number(target) || 0);
  const ref = useRef(null);

  useEffect(() => {
    const numTarget = Number(target) || 0;
    if (numTarget === 0) {
      setCount(0);
      return;
    }

    let animationFrameId;
    const start = Date.now();
    const tick = () => {
      const elapsed = Date.now() - start;
      const progress = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setCount(Math.floor(eased * numTarget));
      if (progress < 1) {
        animationFrameId = requestAnimationFrame(tick);
      } else {
        setCount(numTarget);
      }
    };
    animationFrameId = requestAnimationFrame(tick);

    return () => {
      if (animationFrameId) cancelAnimationFrame(animationFrameId);
    };
  }, [target, duration]);

  return <span ref={ref}>{count.toLocaleString()}{suffix}</span>;
};

/* ─── Animated Command Bar ───────────────────────────────────────── */
const PLACEHOLDERS = [
  'Report a pothole on Main Street...',
  'Report illegal dumping near park...',
  'Report broken street light...',
  'View district map for District 3...',
  'Track your submitted report...',
];
const CommandBar = ({ onAction }) => {
  const [idx, setIdx] = useState(0);
  const [displayed, setDisplayed] = useState('');
  const [typing, setTyping] = useState(true);

  useEffect(() => {
    const full = PLACEHOLDERS[idx];
    let i = typing ? 0 : full.length;
    const interval = setInterval(() => {
      if (typing) {
        setDisplayed(full.slice(0, i + 1));
        i++;
        if (i > full.length) { clearInterval(interval); setTimeout(() => setTyping(false), 1500); }
      } else {
        setDisplayed(full.slice(0, i - 1));
        i--;
        if (i < 0) { clearInterval(interval); setIdx(p => (p + 1) % PLACEHOLDERS.length); setTyping(true); }
      }
    }, typing ? 55 : 25);
    return () => clearInterval(interval);
  }, [idx, typing]);

  return (
    <div onClick={onAction} style={{
      display: 'flex', alignItems: 'center', gap: '12px',
      background: '#fff', border: '1px solid #cbd5e1',
      borderRadius: '8px', padding: '16px 20px', cursor: 'text',
      boxShadow: '0 4px 12px rgba(0,0,0,0.05)', maxWidth: '560px',
      transition: 'border-color 0.2s', width: '100%'
    }}
      onMouseEnter={e => e.currentTarget.style.borderColor = '#1e3a8a'}
      onMouseLeave={e => e.currentTarget.style.borderColor = '#cbd5e1'}
    >
      <span style={{ fontSize: '20px' }}>🔍</span>
      <span style={{ color: '#475569', fontSize: '15px', flex: 1, textAlign: 'left', minWidth: 0 }}>
        {displayed}<span style={{ borderRight: '2px solid #1e3a8a', marginLeft: '1px', animation: 'blink 1s infinite' }}>&nbsp;</span>
      </span>
      <span style={{
        background: '#1e3a8a', color: '#fff', padding: '6px 16px',
        borderRadius: '6px', fontSize: '13px', fontWeight: '600', whiteSpace: 'nowrap'
      }}>File Report →</span>
    </div>
  );
};

/* ─── Main Landing ───────────────────────────────────────────────── */
const Landing = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [currentTime, setCurrentTime] = useState(new Date());
  const [impact, setImpact] = useState({
    totalReports: 0,
    resolutionRate: 0,
    averageResolutionHours: 0,
    resolvedThisMonth: 0,
    categoryTrends: {},
    hotspots: []
  });

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    issueService.getPublicImpact()
      .then(data => {
        if (data && typeof data === 'object') {
          setImpact(data);
        }
      })
      .catch(err => console.error('Failed to load real impact data:', err));
  }, []);

  const handleAccess = () => {
    if (!user) return navigate('/login');
    const isAdmin = user.role === 'admin' || user.role === 'superadmin' || user.isAdmin;
    navigate(isAdmin ? '/admin' : '/home');
  };

  const handlePortalAccess = () => {
    if (!user) return navigate('/login');
    navigate('/home');
  };

  // ── Color Palette ────────────────────────────────────────────────
  const navy   = '#1e3a8a';
  const slate  = '#475569';
  const emerald = '#059669';
  const lightBg = '#f8fafc';

  // ── Dept Bento Data ──────────────────────────────────────────────
  const depts = [
    { icon: '🗑️', name: 'Waste Management',   desc: 'Track and report illegal dumping, overflowing bins, and litter zones.',    color: '#fef3c7', border: '#f59e0b', count: impact.categoryTrends?.['Waste'] ?? 0, category: 'Waste' },
    { icon: '🚰', name: 'Water & Sewage',      desc: 'Report leakages, contamination, flooding, and sewage overflow incidents.',  color: '#e0f2fe', border: '#0284c7', count: (impact.categoryTrends?.['Water'] ?? impact.categoryTrends?.['Water Leak']) ?? 0, category: 'Water' },
    { icon: '🛣️', name: 'Infrastructure & Roads', desc: 'Potholes, broken pavements, damaged roads, and infrastructure hazards.', color: '#f1f5f9', border: '#64748b', count: impact.categoryTrends?.['Infrastructure'] ?? 0, category: 'Infrastructure' },
    { icon: '🏛️', name: 'Public Property',    desc: 'Damaged street lights, vandalized utilities, and public facility repairs.', color: '#dcfce7', border: '#059669', count: impact.categoryTrends?.['Public Property'] ?? 0, category: 'Public Property' },
    { icon: '🚨', name: 'Illegal Dumping',     desc: 'Report unauthorized disposal of materials and hazardous waste deposits.',   color: '#fee2e2', border: '#dc2626', count: impact.categoryTrends?.['Illegal Dumping'] ?? 0, category: 'Waste' },
    { icon: '🌳', name: 'Parks & Environment', desc: 'Fallen trees, air pollution concerns, and municipal green space issues.',    color: '#ede9fe', border: '#7c3aed', count: impact.categoryTrends?.['Other'] ?? 0, category: 'Other' },
  ];

  // ── Process Steps ────────────────────────────────────────────────
  const steps = [
    { icon: '📍', label: 'Citizen Files Report',    desc: 'Drop a geo-tagged pin on the map with photo evidence, voice dictation, and description.' },
    { icon: '🤖', label: 'AI Auto-Categorizes',      desc: 'Our multimodal AI instantly classifies category, severity, and routes to the responsible department.' },
    { icon: '🏢', label: 'Department is Notified',   desc: 'The responsible municipal office receives an automated dispatch sheet and incident alert.' },
    { icon: '🚚', label: 'Field Crew Dispatched',    desc: 'Autonomous route optimization guides cleanup crews via the shortest transit path.' },
    { icon: '✅', label: 'Resolved & Citizen Notified', desc: 'AI verifies cleanup quality and updates the reporter with real-time status changes.' },
  ];

  return (
    <div style={{ fontFamily: 'system-ui, -apple-system, sans-serif', background: lightBg, minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>

      {/* ── Official Top Banner ───────────────────────────── */}
      <div className="landing-top-banner" style={{
        background: navy, color: '#f8fafc',
        display: 'flex', justifyContent: 'space-between', alignItems: 'center',
        padding: '8px 32px', letterSpacing: '0.5px',
        borderBottom: `1px solid rgba(255,255,255,0.1)`
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: emerald, display: 'inline-block' }} />
          <strong style={{ color: '#fff', fontWeight: '600' }}>EcoTracker Portal</strong>
          <span className="banner-separator" style={{ color: '#64748b' }}>&nbsp;|&nbsp;</span>
          <span className="banner-status" style={{ fontSize: '13px' }}>Live Smart City Network</span>
        </div>
        <div className="banner-time" style={{ fontSize: '13px', color: '#cbd5e1' }}>{currentTime.toLocaleTimeString()}</div>
      </div>

      {/* ── Hero Section ──────────────────────────────────── */}
      <section className="landing-hero" style={{ background: '#fff', padding: '100px 32px', borderBottom: '1px solid #e2e8f0' }}>
        <div style={{ maxWidth: '1200px', margin: '0 auto', display: 'flex', alignItems: 'center', gap: '64px' }}>
          
          <div className="hero-content" style={{ flex: 1, textAlign: 'left' }}>
            <div style={{
              display: 'inline-flex', alignItems: 'center', gap: '8px',
              color: emerald, background: '#ecfdf5', borderRadius: '999px',
              padding: '4px 16px', fontSize: '12px', fontWeight: '600',
              border: `1px solid #d1fae5`, marginBottom: '24px', textTransform: 'uppercase', letterSpacing: '1px'
            }}>
              Municipal Environmental Intelligence
            </div>

            <h1 style={{ fontSize: 'clamp(2.5rem, 5vw, 4rem)', fontWeight: '800', color: navy, margin: '0 0 24px', lineHeight: 1.15, letterSpacing: '-1px' }}>
              Track. Report. <span style={{ color: emerald }}>Resolve.</span>
            </h1>

            <p style={{ color: slate, fontSize: 'clamp(1.1rem, 2vw, 1.25rem)', maxWidth: '580px', margin: '0 0 40px', lineHeight: 1.6 }}>
              The official portal for municipal environmental reporting.
              Submit geo-tagged hazard data, track real-time government responses,
              and collaborate for a cleaner, safer city.
            </p>

            <div style={{ marginBottom: '40px' }}>
              <CommandBar onAction={handlePortalAccess} />
            </div>

            <div className="landing-hero-btns" style={{ display: 'flex', gap: '16px', flexWrap: 'wrap' }}>
              <button onClick={handleAccess} style={{
                background: navy, color: '#fff', border: 'none',
                padding: '14px 28px', borderRadius: '6px', fontWeight: '600',
                fontSize: '15px', cursor: 'pointer', transition: 'opacity 0.2s',
                display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px'
              }}
                onMouseEnter={e => e.currentTarget.style.opacity = '0.9'}
                onMouseLeave={e => e.currentTarget.style.opacity = '1'}
              >
                {user ? (user.role === 'admin' || user.isAdmin ? '🛡️ Open Admin Dashboard' : '🗺️ Open Map Portal') : '🚀 Authenticate to Report'}
              </button>
              {user ? (
                <Link to="/my-reports" style={{
                  background: '#fff', color: navy, border: `1px solid ${navy}`,
                  padding: '14px 28px', borderRadius: '6px', fontWeight: '600',
                  fontSize: '15px', cursor: 'pointer', textDecoration: 'none',
                  transition: 'background 0.2s', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px'
                }}
                  onMouseEnter={e => e.currentTarget.style.background = '#f8fafc'}
                  onMouseLeave={e => e.currentTarget.style.background = '#fff'}
                >
                  📋 My Reports
                </Link>
              ) : (
                <Link to="/register" style={{
                  background: '#fff', color: navy, border: `1px solid ${navy}`,
                  padding: '14px 28px', borderRadius: '6px', fontWeight: '600',
                  fontSize: '15px', cursor: 'pointer', textDecoration: 'none',
                  transition: 'background 0.2s', display: 'flex', alignItems: 'center', justifyContent: 'center'
                }}
                  onMouseEnter={e => e.currentTarget.style.background = '#f8fafc'}
                  onMouseLeave={e => e.currentTarget.style.background = '#fff'}
                >
                  Citizen Registration
                </Link>
              )}
            </div>
          </div>
          
          <div className="hero-graphic" style={{ flex: 1, display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
            <div style={{ width: '100%', maxWidth: '420px', aspectRatio: '1', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              {/* Main morphing blob */}
              <div className="liquid-blob-main" style={{
                position: 'absolute', width: '75%', height: '75%',
                background: 'linear-gradient(135deg, rgba(96,165,250,0.35) 0%, rgba(59,130,246,0.2) 40%, rgba(5,150,105,0.15) 100%)',
                borderRadius: '30% 70% 70% 30% / 30% 30% 70% 70%',
                animation: 'morphBlob1 8s ease-in-out infinite',
                filter: 'blur(1px)',
                boxShadow: '0 0 60px rgba(96,165,250,0.15), inset 0 0 40px rgba(255,255,255,0.3)',
              }} />
              {/* Secondary floating blob */}
              <div className="liquid-blob-secondary" style={{
                position: 'absolute', width: '45%', height: '45%', top: '5%', right: '8%',
                background: 'linear-gradient(160deg, rgba(96,165,250,0.3) 0%, rgba(147,197,253,0.2) 60%, rgba(224,242,254,0.3) 100%)',
                borderRadius: '50% 50% 50% 50% / 60% 40% 60% 40%',
                animation: 'morphBlob2 6s ease-in-out infinite',
                filter: 'blur(0.5px)',
                boxShadow: 'inset 0 0 30px rgba(255,255,255,0.4)',
              }} />
              {/* Third small orbiting blob */}
              <div className="liquid-blob-tertiary" style={{
                position: 'absolute', width: '28%', height: '28%', bottom: '12%', left: '12%',
                background: 'linear-gradient(180deg, rgba(5,150,105,0.2) 0%, rgba(52,211,153,0.15) 50%, rgba(209,250,229,0.25) 100%)',
                borderRadius: '60% 40% 30% 70% / 60% 30% 70% 40%',
                animation: 'morphBlob3 7s ease-in-out infinite',
                filter: 'blur(0.5px)',
                boxShadow: 'inset 0 0 20px rgba(255,255,255,0.3)',
              }} />
              {/* Glossy highlight sphere */}
              <div style={{
                position: 'absolute', width: '18%', height: '18%', top: '20%', left: '35%',
                background: 'radial-gradient(circle at 35% 35%, rgba(255,255,255,0.8) 0%, rgba(191,219,254,0.3) 50%, transparent 70%)',
                borderRadius: '50%',
                animation: 'floatSphere 5s ease-in-out infinite',
              }} />
              {/* Small accent sphere */}
              <div style={{
                position: 'absolute', width: '10%', height: '10%', bottom: '30%', right: '20%',
                background: 'radial-gradient(circle at 40% 40%, rgba(255,255,255,0.9) 0%, rgba(96,165,250,0.2) 60%, transparent 80%)',
                borderRadius: '50%',
                animation: 'floatSphere 4s ease-in-out 1s infinite',
              }} />
            </div>
          </div>
        </div>
      </section>

      {/* ── Number Ticker Stats ───────────────────────────── */}
      <section style={{ background: navy, padding: '64px 32px' }}>
        <div className="landing-stats-grid" style={{ maxWidth: '1200px', margin: '0 auto', display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '24px' }}>
          {[
            { label: 'Reports Logged',       value: impact.totalReports ?? 0,              suffix: '',   borderTop: '#60a5fa' },
            { label: 'Resolution Rate',       value: impact.resolutionRate ?? 0,            suffix: '%', borderTop: '#34d399' },
            { label: 'Avg. Response Time',    value: impact.averageResolutionHours ?? 0,    suffix: 'h', borderTop: '#fbbf24' },
            { label: 'Resolved This Month',   value: impact.resolvedThisMonth ?? 0,         suffix: '',  borderTop: '#f472b6' },
          ].map(stat => (
            <div key={stat.label} style={{ background: '#fff', borderRadius: '8px', padding: '32px 24px', borderTop: `4px solid ${stat.borderTop}`, boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)', textAlign: 'center' }}>
              <div style={{ fontSize: '2.5rem', fontWeight: '700', color: navy, lineHeight: 1 }}>
                <NumberTicker target={Number(stat.value)} suffix={stat.suffix} />
              </div>
              <div style={{ color: slate, fontSize: '14px', marginTop: '12px', fontWeight: '500' }}>{stat.label}</div>
            </div>
          ))}
        </div>
      </section>

      {/* ── How It Works – Vertical Timeline ─────────────── */}
      <section style={{ padding: '80px 32px', background: '#fff', borderBottom: '1px solid #e2e8f0' }}>
        <div style={{ maxWidth: '800px', margin: '0 auto' }}>
          <div style={{ textAlign: 'center', marginBottom: '64px' }}>
            <h2 style={{ fontSize: '2rem', fontWeight: '700', color: navy, margin: '0 0 16px' }}>Resolution Workflow</h2>
            <p style={{ color: slate, fontSize: '1.1rem', margin: 0 }}>Transparent reporting from submission to resolution.</p>
          </div>
          <div style={{ position: 'relative', paddingLeft: '28px' }}>
            {/* Vertical Line */}
            <div style={{ position: 'absolute', left: '55px', top: '10px', bottom: '10px', width: '2px', background: '#e2e8f0' }} />
            {steps.map((step, i) => (
              <div key={i} style={{ display: 'flex', gap: '32px', marginBottom: i < steps.length - 1 ? '48px' : 0, alignItems: 'flex-start' }}>
                <div style={{
                  width: '56px', height: '56px', borderRadius: '50%', flexShrink: 0,
                  background: '#fff', border: `2px solid ${i === steps.length - 1 ? emerald : '#cbd5e1'}`,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: '20px', position: 'relative', zIndex: 1,
                  boxShadow: '0 2px 4px rgba(0,0,0,0.05)'
                }}>
                  {step.icon}
                </div>
                <div style={{ paddingTop: '10px', flex: 1 }}>
                  <div style={{ fontWeight: '600', fontSize: '18px', color: navy, marginBottom: '8px' }}>
                    <span style={{ color: '#94a3b8', fontSize: '14px', fontWeight: '500', marginRight: '12px' }}>0{i + 1}</span>
                    {step.label}
                  </div>
                  <div style={{ color: slate, fontSize: '15px', lineHeight: 1.6 }}>{step.desc}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Bento Grid – City Departments ────────────────── */}
      <section style={{ padding: '80px 32px', background: lightBg }}>
        <div style={{ maxWidth: '1200px', margin: '0 auto' }}>
          <div style={{ textAlign: 'center', marginBottom: '64px' }}>
            <h2 style={{ fontSize: '2rem', fontWeight: '700', color: navy, margin: '0 0 16px' }}>Operational Divisions</h2>
            <p style={{ color: slate, fontSize: '1.1rem', margin: 0 }}>Issues are automatically classified and routed to the corresponding department.</p>
          </div>
          <div className="landing-bento-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '24px' }}>
            {depts.map(dept => (
              <div key={dept.name}
                onClick={handlePortalAccess}
                title="Click to explore and report cases in this division"
                style={{
                  background: '#fff', borderRadius: '8px', padding: '32px 24px',
                  border: `1px solid #e2e8f0`, cursor: 'pointer',
                  borderLeft: `4px solid ${dept.border}`,
                  boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
                  transition: 'transform 0.2s, box-shadow 0.2s, border-color 0.2s',
                  display: 'flex', flexDirection: 'column'
                }}
                onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-4px)'; e.currentTarget.style.boxShadow = '0 10px 15px -3px rgba(0,0,0,0.1)'; }}
                onMouseLeave={e => { e.currentTarget.style.transform = 'translateY(0)'; e.currentTarget.style.boxShadow = '0 1px 3px rgba(0,0,0,0.05)'; }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '24px' }}>
                  <div style={{ fontSize: '28px' }}>
                    {dept.icon}
                  </div>
                  <div style={{ background: '#f8fafc', color: slate, border: '1px solid #e2e8f0', borderRadius: '4px', padding: '4px 12px', fontSize: '12px', fontWeight: '600' }}>
                    {dept.count} cases
                  </div>
                </div>
                <div style={{ fontWeight: '600', fontSize: '18px', color: navy, marginBottom: '12px' }}>{dept.name}</div>
                <div style={{ color: slate, fontSize: '14px', lineHeight: 1.6, flex: 1 }}>{dept.desc}</div>
                <div style={{ marginTop: '16px', color: emerald, fontSize: '13px', fontWeight: '600', display: 'flex', alignItems: 'center', gap: '4px' }}>
                  Report or View Live →
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Infinite Marquee ──────────────────────────────── */}
      <div style={{ background: '#fff', borderTop: `1px solid #e2e8f0`, borderBottom: `1px solid #e2e8f0`, overflow: 'hidden', padding: '16px 0' }}>
        <div style={{ display: 'flex', gap: '64px', animation: 'marquee 25s linear infinite', width: 'max-content' }}>
          {(impact?.hotspots?.length
            ? [...impact.hotspots, ...impact.hotspots, ...impact.hotspots]
            : ['🛰️ Live Network Operational', '📍 Real-Time Coordinate Tracking', '🛡️ Municipal Response Dispatch Active', '🌱 EcoTracker Platform Connected']
          ).map((spot, i) => (
            <span key={i} style={{ color: slate, fontSize: '14px', fontWeight: '500', whiteSpace: 'nowrap', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span style={{ width: '6px', height: '6px', background: emerald, borderRadius: '50%' }}></span>
              {typeof spot === 'string' ? spot : `${spot.area}: ${spot.reports} reports`}
            </span>
          ))}
        </div>
      </div>

      {/* ── CTA Section ───────────────────────────────────── */}
      <section style={{ background: navy, padding: '80px 32px', textAlign: 'center' }}>
        <div style={{ maxWidth: '600px', margin: '0 auto' }}>
          <h2 style={{ color: '#fff', fontSize: '2.5rem', fontWeight: '700', margin: '0 0 24px' }}>
            Be a Responsible Citizen
          </h2>
          <p style={{ color: '#94a3b8', fontSize: '1.1rem', lineHeight: 1.6, marginBottom: '40px' }}>
            Every report you file helps your city become cleaner, safer, and smarter.
            Join thousands of citizens already making a difference.
          </p>
          <div className="landing-cta-btns" style={{ display: 'flex', gap: '16px', justifyContent: 'center', flexWrap: 'wrap' }}>
            <button onClick={() => {
              if (!user) return navigate('/register');
              const isAdmin = user.role === 'admin' || user.role === 'superadmin' || user.isAdmin;
              navigate(isAdmin ? '/admin' : '/home');
            }} style={{
              background: emerald, color: '#fff', border: 'none',
              padding: '14px 32px', borderRadius: '6px', fontWeight: '600',
              fontSize: '15px', cursor: 'pointer', transition: 'background 0.2s',
            }}
              onMouseEnter={e => e.currentTarget.style.background = '#047857'}
              onMouseLeave={e => e.currentTarget.style.background = emerald}
            >
              {user ? (user.role === 'admin' || user.isAdmin ? 'Open Admin Portal' : 'Open Portal') : 'Register as Citizen'}
            </button>
            <Link to="/leaderboard" style={{
              background: 'transparent', color: '#fff',
              border: '1px solid #334155',
              padding: '14px 32px', borderRadius: '6px', fontWeight: '600',
              fontSize: '15px', cursor: 'pointer', textDecoration: 'none',
              transition: 'background 0.2s'
            }}
              onMouseEnter={e => e.currentTarget.style.background = '#1e293b'}
              onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
            >
              View Leaderboard
            </Link>
          </div>
        </div>
      </section>

      {/* ── Footer ────────────────────────────────────────── */}
      <footer style={{ background: '#0f172a', borderTop: '1px solid #1e293b', color: '#64748b', padding: '32px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px', fontSize: '14px', marginTop: 'auto' }}>
        <div>© {new Date().getFullYear()} EcoTracker Portal. All rights reserved.</div>
        <div style={{ display: 'flex', gap: '32px' }}>
          <Link to="/login" style={{ color: '#94a3b8', textDecoration: 'none', transition: 'color 0.2s' }} onMouseEnter={e=>e.target.style.color='#fff'} onMouseLeave={e=>e.target.style.color='#94a3b8'}>Login</Link>
          <Link to="/register" style={{ color: '#94a3b8', textDecoration: 'none', transition: 'color 0.2s' }} onMouseEnter={e=>e.target.style.color='#fff'} onMouseLeave={e=>e.target.style.color='#94a3b8'}>Register</Link>
          <Link to="/leaderboard" style={{ color: '#94a3b8', textDecoration: 'none', transition: 'color 0.2s' }} onMouseEnter={e=>e.target.style.color='#fff'} onMouseLeave={e=>e.target.style.color='#94a3b8'}>Leaderboard</Link>
        </div>
      </footer>

      {/* ── Keyframes ─────────────────────────────────────── */}
      <style>{`
        @keyframes blink { 0%,100%{opacity:1} 50%{opacity:0} }
        @keyframes marquee { from{transform:translateX(0)} to{transform:translateX(-50%)} }

        @keyframes morphBlob1 {
          0%, 100% { border-radius: 30% 70% 70% 30% / 30% 30% 70% 70%; transform: rotate(0deg) scale(1); }
          25% { border-radius: 58% 42% 55% 45% / 56% 64% 36% 44%; transform: rotate(5deg) scale(1.04); }
          50% { border-radius: 50% 50% 33% 67% / 55% 27% 73% 45%; transform: rotate(-3deg) scale(0.97); }
          75% { border-radius: 33% 67% 58% 42% / 63% 38% 62% 37%; transform: rotate(4deg) scale(1.02); }
        }
        @keyframes morphBlob2 {
          0%, 100% { border-radius: 50% 50% 50% 50% / 60% 40% 60% 40%; transform: translate(0, 0) scale(1); }
          33% { border-radius: 40% 60% 65% 35% / 45% 55% 45% 55%; transform: translate(-8px, 12px) scale(1.06); }
          66% { border-radius: 65% 35% 40% 60% / 55% 35% 65% 45%; transform: translate(6px, -8px) scale(0.95); }
        }
        @keyframes morphBlob3 {
          0%, 100% { border-radius: 60% 40% 30% 70% / 60% 30% 70% 40%; transform: translate(0, 0) rotate(0deg); }
          33% { border-radius: 40% 60% 70% 30% / 40% 70% 30% 60%; transform: translate(10px, -6px) rotate(-8deg); }
          66% { border-radius: 30% 70% 40% 60% / 50% 40% 60% 50%; transform: translate(-6px, 10px) rotate(6deg); }
        }
        @keyframes floatSphere {
          0%, 100% { transform: translate(0, 0) scale(1); opacity: 0.8; }
          50% { transform: translate(8px, -12px) scale(1.15); opacity: 1; }
        }

        @media (max-width: 1024px) {
          .landing-hero > div { flex-direction: column !important; text-align: center !important; }
          .hero-content { text-align: center !important; }
          .landing-hero-btns { justify-content: center !important; }
          .hero-graphic { display: none !important; }
          .landing-stats-grid { grid-template-columns: repeat(2, 1fr) !important; }
          .landing-bento-grid { grid-template-columns: repeat(2, 1fr) !important; }
        }

        @media (max-width: 768px) {
          .landing-top-banner { flex-direction: column; gap: 8px; text-align: center; }
          .landing-bento-grid { grid-template-columns: 1fr !important; }
          .landing-cta-btns { flex-direction: column !important; align-items: stretch !important; }
          .landing-cta-btns a, .landing-cta-btns button { width: 100% !important; box-sizing: border-box; text-align: center; }
          .landing-hero-btns { flex-direction: column !important; align-items: stretch !important; }
          .landing-hero-btns a, .landing-hero-btns button { width: 100% !important; box-sizing: border-box; text-align: center; }
        }

        @media (max-width: 480px) {
          .banner-separator, .banner-status { display: none !important; }
          .landing-stats-grid { grid-template-columns: 1fr !important; }
        }
      `}</style>
    </div>
  );
};

export default Landing;
