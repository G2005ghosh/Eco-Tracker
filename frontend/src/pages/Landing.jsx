import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/useAuth';
import { issueService } from '../services/issueService';
import ParticleBlobs from '../components/ParticleBlobs';

/* ─── Animated Number Ticker ─────────────────────────────────────── */
const NumberTicker = ({ target, suffix = '', duration = 2000 }) => {
  const [count, setCount] = useState(0);
  const ref = useRef(null);
  const started = useRef(false);

  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting && !started.current) {
        started.current = true;
        const start = Date.now();
        const tick = () => {
          const elapsed = Date.now() - start;
          const progress = Math.min(elapsed / duration, 1);
          const eased = 1 - Math.pow(1 - progress, 3);
          setCount(Math.floor(eased * target));
          if (progress < 1) requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      }
    }, { threshold: 0.3 });
    if (ref.current) observer.observe(ref.current);
    return () => observer.disconnect();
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
      background: '#fff', border: '2px solid #cbd5e1',
      borderRadius: '14px', padding: '16px 20px', cursor: 'text',
      boxShadow: '0 4px 24px rgba(30,58,138,0.10)', maxWidth: '560px',
      margin: '0 auto', transition: 'border-color 0.2s',
    }}
      onMouseEnter={e => e.currentTarget.style.borderColor = '#1e3a8a'}
      onMouseLeave={e => e.currentTarget.style.borderColor = '#cbd5e1'}
    >
      <span style={{ fontSize: '20px' }}>🔍</span>
      <span style={{ color: '#64748b', fontSize: '15px', flex: 1, textAlign: 'left', minWidth: 0 }}>
        {displayed}<span style={{ borderRight: '2px solid #1e3a8a', marginLeft: '1px', animation: 'blink 1s infinite' }}>&nbsp;</span>
      </span>
      <span style={{
        background: '#1e3a8a', color: '#fff', padding: '6px 16px',
        borderRadius: '8px', fontSize: '13px', fontWeight: '700', whiteSpace: 'nowrap'
      }}>File Report →</span>
    </div>
  );
};

/* ─── Dot Grid Background ────────────────────────────────────────── */
const DotGrid = () => (
  <div style={{
    position: 'absolute', inset: 0, overflow: 'hidden', zIndex: 0, pointerEvents: 'none',
    backgroundImage: 'radial-gradient(circle, #1e3a8a22 1px, transparent 1px)',
    backgroundSize: '28px 28px',
  }} />
);

/* ─── Main Landing ───────────────────────────────────────────────── */
const Landing = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [currentTime, setCurrentTime] = useState(new Date());
  const [impact, setImpact] = useState(null);

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    issueService.getPublicImpact().then(setImpact).catch(() => setImpact(null));
  }, []);

  const handleAccess = () => {
    if (!user) return navigate('/login');
    const isAdmin = user.role === 'admin' || user.role === 'superadmin' || user.isAdmin;
    navigate(isAdmin ? '/admin' : '/home');
  };

  // ── Color Palette ────────────────────────────────────────────────
  const navy   = '#1e3a8a';
  const slate  = '#475569';
  const emerald = '#059669';
  const lightBg = '#f8fafc';

  // ── Dept Bento Data ──────────────────────────────────────────────
  const depts = [
    { icon: '🗑️', name: 'Waste Management',   desc: 'Track and report illegal dumping, overflowing bins, and litter zones.',    color: '#fef3c7', border: '#f59e0b', count: impact?.categoryTrends?.['Waste'] ?? '—' },
    { icon: '🚰', name: 'Water & Sewage',      desc: 'Report leakages, contamination, flooding, and sewage overflow incidents.',  color: '#e0f2fe', border: '#0284c7', count: impact?.categoryTrends?.['Water Leak'] ?? '—' },
    { icon: '🛣️', name: 'Public Works',        desc: 'Potholes, broken pavements, damaged roads, and infrastructure hazards.',   color: '#f1f5f9', border: '#64748b', count: impact?.categoryTrends?.['Infrastructure'] ?? '—' },
    { icon: '🌳', name: 'Parks & Environment', desc: 'Fallen trees, air quality concerns, and green space maintenance issues.',   color: '#dcfce7', border: '#059669', count: impact?.categoryTrends?.['Fallen Tree'] ?? '—' },
    { icon: '🚨', name: 'Illegal Dumping',     desc: 'Report unauthorized disposal of materials and hazardous waste deposits.',   color: '#fee2e2', border: '#dc2626', count: impact?.categoryTrends?.['Illegal Dumping'] ?? '—' },
    { icon: '💨', name: 'Air Quality',         desc: 'Monitor and report industrial emissions and air pollution incidents.',       color: '#ede9fe', border: '#7c3aed', count: impact?.categoryTrends?.['Air Pollution'] ?? '—' },
  ];

  // ── Process Steps ────────────────────────────────────────────────
  const steps = [
    { icon: '📍', label: 'Citizen Files Report',    desc: 'Drop a geo-tagged pin on the map with photo evidence and description.' },
    { icon: '🤖', label: 'AI Auto-Categorizes',      desc: 'Our AI instantly classifies category, severity, and routes to the right department.' },
    { icon: '🏢', label: 'Department is Notified',   desc: 'The responsible city department receives an instant alert and ticket.' },
    { icon: '🚚', label: 'Field Crew Dispatched',    desc: 'Maintenance crew is dispatched with full location and photo details.' },
    { icon: '✅', label: 'Resolved & Citizen Notified', desc: 'Issue is marked Resolved and the reporter receives a confirmation email.' },
  ];

  return (
    <div style={{ fontFamily: 'system-ui, -apple-system, sans-serif', background: lightBg, minHeight: '100vh' }}>

      {/* ── Official Top Banner ───────────────────────────── */}
      <div className="landing-top-banner" style={{
        background: navy, color: '#bfdbfe',
        display: 'flex', justifyContent: 'space-between', alignItems: 'center',
        padding: '10px 32px', letterSpacing: '0.4px',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <span style={{ width: '10px', height: '10px', borderRadius: '50%', background: '#4ade80', display: 'inline-block', boxShadow: '0 0 8px #4ade80' }} />
          <strong style={{ color: '#fff' }}>EcoTracker Gov Portal</strong><span className="banner-separator">&nbsp;|&nbsp;</span><span className="banner-status">All Systems Operational</span>
        </div>
        <div className="banner-time">SYSTEM TIME: {currentTime.toLocaleTimeString()} IST</div>
      </div>

      {/* ── Hero Section ──────────────────────────────────── */}
      <section style={{ position: 'relative', background: `linear-gradient(160deg, #eff6ff 0%, #f0fdf4 50%, #f8fafc 100%)`, padding: '80px 24px 60px', textAlign: 'center', overflow: 'hidden' }}>
        <ParticleBlobs color="#059669" count={30} contained />
        <DotGrid />
        <div style={{ position: 'relative', zIndex: 1 }}>
          <div style={{
            display: 'inline-flex', alignItems: 'center', gap: '8px',
            background: '#e0f2fe', color: navy, borderRadius: '999px',
            padding: '6px 18px', fontSize: '13px', fontWeight: '700',
            border: `1px solid #bae6fd`, marginBottom: '24px', letterSpacing: '0.5px'
          }}>
            🏛️ Municipal Environmental Infrastructure Portal
          </div>

          <h1 style={{ fontSize: 'clamp(2.2rem, 5vw, 3.8rem)', fontWeight: '900', color: navy, margin: '0 0 20px', lineHeight: 1.1 }}>
            Track. Report. <span style={{ color: emerald }}>Resolve.</span>
          </h1>

          <p style={{ color: slate, fontSize: 'clamp(1rem, 2vw, 1.2rem)', maxWidth: '600px', margin: '0 auto 36px', lineHeight: 1.7 }}>
            The official Smart City portal for municipal environmental reporting.
            Submit geo-tagged hazard data, track real-time government responses,
            and maintain community safety standards.
          </p>

          {/* Animated Command Bar */}
          <CommandBar onAction={handleAccess} />

          <div style={{ display: 'flex', gap: '12px', justifyContent: 'center', marginTop: '24px', flexWrap: 'wrap' }}>
            <button onClick={handleAccess} style={{
              background: navy, color: '#fff', border: 'none',
              padding: '14px 32px', borderRadius: '10px', fontWeight: '800',
              fontSize: '15px', cursor: 'pointer', transition: 'transform 0.2s',
              boxShadow: `0 4px 20px ${navy}44`,
            }}
              onMouseEnter={e => e.currentTarget.style.transform = 'translateY(-2px)'}
              onMouseLeave={e => e.currentTarget.style.transform = 'translateY(0)'}
            >
              {user ? '🗺️ Enter Dashboard' : '🔐 Authenticate to Report'}
            </button>
            {!user && (
              <Link to="/register" style={{
                background: '#fff', color: navy, border: `2px solid ${navy}`,
                padding: '14px 32px', borderRadius: '10px', fontWeight: '700',
                fontSize: '15px', cursor: 'pointer', textDecoration: 'none',
                transition: 'background 0.2s',
              }}
                onMouseEnter={e => e.currentTarget.style.background = '#eff6ff'}
                onMouseLeave={e => e.currentTarget.style.background = '#fff'}
              >
                📋 Citizen Registration
              </Link>
            )}
          </div>
        </div>
      </section>

      {/* ── Number Ticker Stats ───────────────────────────── */}
      <section style={{ background: navy, padding: '48px 24px' }}>
        <div style={{ maxWidth: '900px', margin: '0 auto', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '32px', textAlign: 'center' }}>
          {[
            { label: 'Reports Logged',       value: impact?.totalReports ?? 0,              suffix: '+', color: '#bfdbfe' },
            { label: 'Resolution Rate',       value: impact?.resolutionRate ?? 0,            suffix: '%', color: '#6ee7b7' },
            { label: 'Avg. Response (hrs)',   value: impact?.averageResolutionHours ?? 0,    suffix: 'h', color: '#fde68a' },
            { label: 'Resolved This Month',   value: impact?.resolvedThisMonth ?? 0,         suffix: '',  color: '#f9a8d4' },
          ].map(stat => (
            <div key={stat.label}>
              <div style={{ fontSize: 'clamp(2rem, 4vw, 3rem)', fontWeight: '900', color: stat.color, lineHeight: 1 }}>
                <NumberTicker target={Number(stat.value)} suffix={stat.suffix} />
              </div>
              <div style={{ color: '#93c5fd', fontSize: '13px', marginTop: '8px', letterSpacing: '0.5px', textTransform: 'uppercase' }}>{stat.label}</div>
            </div>
          ))}
        </div>
      </section>

      {/* ── How It Works – Animated Timeline ─────────────── */}
      <section style={{ padding: '80px 24px', background: '#fff' }}>
        <div style={{ maxWidth: '800px', margin: '0 auto' }}>
          <div style={{ textAlign: 'center', marginBottom: '56px' }}>
            <div style={{ color: emerald, fontWeight: '700', fontSize: '13px', letterSpacing: '1px', textTransform: 'uppercase', marginBottom: '8px' }}>Transparency Protocol</div>
            <h2 style={{ fontSize: 'clamp(1.6rem, 3vw, 2.4rem)', fontWeight: '900', color: navy, margin: 0 }}>How Your Report Gets Resolved</h2>
          </div>
          <div style={{ position: 'relative' }}>
            {/* Vertical Line */}
            <div style={{ position: 'absolute', left: '35px', top: '20px', bottom: '20px', width: '2px', background: 'linear-gradient(to bottom, #1e3a8a, #059669)', borderRadius: '2px' }} />
            {steps.map((step, i) => (
              <div key={i} style={{ display: 'flex', gap: '24px', marginBottom: i < steps.length - 1 ? '36px' : 0, alignItems: 'flex-start' }}>
                <div style={{
                  width: '72px', height: '72px', borderRadius: '50%', flexShrink: 0,
                  background: i === steps.length - 1 ? '#dcfce7' : '#eff6ff',
                  border: `3px solid ${i === steps.length - 1 ? emerald : navy}`,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: '28px', position: 'relative', zIndex: 1,
                  boxShadow: '0 2px 12px rgba(0,0,0,0.08)'
                }}>
                  {step.icon}
                </div>
                <div style={{ paddingTop: '16px' }}>
                  <div style={{ fontWeight: '800', fontSize: '16px', color: navy, marginBottom: '4px' }}>
                    <span style={{ color: slate, fontSize: '12px', fontWeight: '600', marginRight: '8px' }}>Step {i + 1}</span>
                    {step.label}
                  </div>
                  <div style={{ color: slate, fontSize: '14px', lineHeight: 1.6 }}>{step.desc}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Bento Grid – City Departments ────────────────── */}
      <section style={{ padding: '80px 24px', background: lightBg }}>
        <div style={{ maxWidth: '1040px', margin: '0 auto' }}>
          <div style={{ textAlign: 'center', marginBottom: '48px' }}>
            <div style={{ color: navy, fontWeight: '700', fontSize: '13px', letterSpacing: '1px', textTransform: 'uppercase', marginBottom: '8px' }}>Municipal Services</div>
            <h2 style={{ fontSize: 'clamp(1.6rem, 3vw, 2.4rem)', fontWeight: '900', color: navy, margin: 0 }}>City Departments Covered</h2>
            <p style={{ color: slate, marginTop: '12px', fontSize: '15px' }}>Reports are automatically routed to the responsible department.</p>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))', gap: '20px' }}>
            {depts.map(dept => (
              <div key={dept.name}
                style={{
                  background: '#fff', borderRadius: '16px', padding: '24px',
                  border: `1px solid #e2e8f0`, cursor: 'default',
                  transition: 'transform 0.2s, box-shadow 0.2s',
                  borderLeft: `4px solid ${dept.border}`,
                  boxShadow: '0 2px 12px rgba(0,0,0,0.04)',
                }}
                onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-4px)'; e.currentTarget.style.boxShadow = '0 12px 32px rgba(0,0,0,0.10)'; }}
                onMouseLeave={e => { e.currentTarget.style.transform = 'translateY(0)'; e.currentTarget.style.boxShadow = '0 2px 12px rgba(0,0,0,0.04)'; }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '12px' }}>
                  <div style={{ width: '48px', height: '48px', background: dept.color, borderRadius: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '24px' }}>
                    {dept.icon}
                  </div>
                  <div style={{ background: dept.color, color: dept.border, borderRadius: '999px', padding: '4px 12px', fontSize: '12px', fontWeight: '800' }}>
                    {dept.count} reports
                  </div>
                </div>
                <div style={{ fontWeight: '800', fontSize: '16px', color: navy, marginBottom: '6px' }}>{dept.name}</div>
                <div style={{ color: slate, fontSize: '13px', lineHeight: 1.6 }}>{dept.desc}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Infinite Marquee ──────────────────────────────── */}
      <div style={{ background: '#e0f2fe', borderTop: `2px solid #bae6fd`, borderBottom: `2px solid #bae6fd`, overflow: 'hidden', padding: '14px 0' }}>
        <div style={{ display: 'flex', gap: '48px', animation: 'marquee 20s linear infinite', width: 'max-content' }}>
          {(impact?.hotspots?.length
            ? [...impact.hotspots, ...impact.hotspots, ...impact.hotspots]
            : ['District 1 • 12 Reports', 'Madhapur • Pothole Resolved', 'HiTech City • 3 Active Issues', 'Gachibowli • Water Leak Resolved', 'Kondapur • 7 Reports', 'Banjara Hills • Waste Cleared']
          ).map((spot, i) => (
            <span key={i} style={{ color: navy, fontSize: '13px', fontWeight: '600', whiteSpace: 'nowrap' }}>
              🔵 {typeof spot === 'string' ? spot : `${spot.area}: ${spot.reports} reports`}
            </span>
          ))}
        </div>
      </div>

      {/* ── CTA Section ───────────────────────────────────── */}
      <section style={{ background: `linear-gradient(135deg, ${navy} 0%, #1e40af 100%)`, padding: '80px 24px', textAlign: 'center' }}>
        <div style={{ maxWidth: '600px', margin: '0 auto' }}>
          <div style={{ fontSize: '48px', marginBottom: '16px' }}>🏙️</div>
          <h2 style={{ color: '#fff', fontSize: 'clamp(1.6rem, 3vw, 2.4rem)', fontWeight: '900', margin: '0 0 16px' }}>
            Be a Responsible Citizen
          </h2>
          <p style={{ color: '#bfdbfe', fontSize: '16px', lineHeight: 1.7, marginBottom: '36px' }}>
            Every report you file helps your city become cleaner, safer, and smarter.
            Join thousands of citizens already making a difference.
          </p>
          <div style={{ display: 'flex', gap: '12px', justifyContent: 'center', flexWrap: 'wrap' }}>
            <button onClick={() => {
              if (!user) return navigate('/register');
              const isAdmin = user.role === 'admin' || user.role === 'superadmin' || user.isAdmin;
              navigate(isAdmin ? '/admin' : '/home');
            }} style={{
              background: '#fff', color: navy, border: 'none',
              padding: '16px 40px', borderRadius: '12px', fontWeight: '900',
              fontSize: '16px', cursor: 'pointer', transition: 'transform 0.2s',
            }}
              onMouseEnter={e => e.currentTarget.style.transform = 'translateY(-2px)'}
              onMouseLeave={e => e.currentTarget.style.transform = 'translateY(0)'}
            >
              {user ? (user.role === 'admin' || user.isAdmin ? '🛠️ Open Admin Portal' : '🗺️ Open Map Portal') : '📋 Register as Citizen'}
            </button>
            <Link to="/leaderboard" style={{
              background: 'transparent', color: '#fff',
              border: '2px solid rgba(255,255,255,0.5)',
              padding: '16px 32px', borderRadius: '12px', fontWeight: '700',
              fontSize: '16px', cursor: 'pointer', textDecoration: 'none',
            }}>
              🏆 View Leaderboard
            </Link>
          </div>
        </div>
      </section>

      {/* ── Footer ────────────────────────────────────────── */}
      <div style={{ background: '#0f172a', color: '#475569', padding: '24px 32px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px', fontSize: '13px' }}>
        <div>© 2026 EcoTracker Government Portal. All rights reserved.</div>
        <div style={{ display: 'flex', gap: '24px' }}>
          <Link to="/login" style={{ color: '#64748b', textDecoration: 'none' }}>Login</Link>
          <Link to="/register" style={{ color: '#64748b', textDecoration: 'none' }}>Register</Link>
          <Link to="/leaderboard" style={{ color: '#64748b', textDecoration: 'none' }}>Leaderboard</Link>
        </div>
      </div>

      {/* ── Keyframes ─────────────────────────────────────── */}
      <style>{`
        @keyframes blink { 0%,100%{opacity:1} 50%{opacity:0} }
        @keyframes marquee { from{transform:translateX(0)} to{transform:translateX(-50%)} }

        .landing-top-banner { font-size: 15px; }

        @media (max-width: 768px) {
          .landing-top-banner { flex-direction: column; gap: 8px; font-size: 14px; padding: 12px 20px !important; text-align: center; }
          .landing-top-banner > div { justify-content: center; width: 100%; }
          
          .landing-stats-grid { grid-template-columns: repeat(2, 1fr) !important; gap: 20px !important; }
          .landing-bento-grid { grid-template-columns: 1fr !important; }
          .landing-timeline { padding: 0 !important; }
          .landing-cta-btns { flex-direction: column !important; align-items: center !important; }
          .landing-cta-btns a, .landing-cta-btns button { width: 100% !important; max-width: 320px !important; }
          .landing-hero-btns { flex-direction: column !important; align-items: center !important; }
          .landing-hero-btns a, .landing-hero-btns button { width: 100% !important; max-width: 320px !important; }
        }

        @media (max-width: 480px) {
          .landing-top-banner { font-size: 13px; }
          .banner-separator, .banner-status { display: none; }
          
          .landing-stats-grid { grid-template-columns: 1fr 1fr !important; }
          .landing-ticker { display: none; }
        }
      `}</style>
    </div>
  );
};

export default Landing;
