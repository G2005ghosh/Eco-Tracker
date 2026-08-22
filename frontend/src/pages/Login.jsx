import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/useAuth';
import ParticleBlobs from '../components/ParticleBlobs';

/* ── Shared Styles ─────────────────────────────────────────────── */
const navy   = '#1e3a8a';
const emerald = '#059669';
const slate  = '#475569';

const inputStyle = (focused) => ({
  width: '100%', padding: '12px 16px', fontSize: '14px',
  border: `2px solid ${focused ? emerald : '#e2e8f0'}`,
  borderRadius: '10px', outline: 'none', background: 'rgba(255,255,255,0.85)',
  color: '#0f172a', transition: 'border-color 0.2s',
  backdropFilter: 'blur(4px)',
});

const labelStyle = {
  fontSize: '12px', fontWeight: '700', color: navy,
  textTransform: 'uppercase', letterSpacing: '0.6px', marginBottom: '6px', display: 'block',
};

/* ── Dot Grid ──────────────────────────────────────────────────── */
const DotGrid = () => (
  <div style={{
    position: 'fixed', inset: 0, zIndex: 0, pointerEvents: 'none',
    backgroundImage: 'radial-gradient(circle, #1e3a8a18 1px, transparent 1px)',
    backgroundSize: '28px 28px',
  }} />
);

/* ─────────────────────────────────────────────────────────────── */
const Login = () => {
  const [email, setEmail]           = useState('');
  const [password, setPassword]     = useState('');
  const [showPass, setShowPass]     = useState(false);
  const [error, setError]           = useState('');
  const [loading, setLoading]       = useState(false);
  const [focusField, setFocusField] = useState('');
  const navigate = useNavigate();
  const { login } = useAuth();

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(email, password);
      navigate('/home');
    } catch (err) {
      setError(err.message || 'Authentication failed. Please check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{
      minHeight: '100vh', display: 'flex', alignItems: 'stretch',
      background: `linear-gradient(145deg, #eff6ff 0%, #f0fdf4 60%, #f8fafc 100%)`,
      fontFamily: 'system-ui, -apple-system, sans-serif', position: 'relative',
    }}>
      <ParticleBlobs color="#1e3a8a" count={45} />
      <DotGrid />

      {/* ── Left Panel ── */}
      <div style={{
        flex: '0 0 42%', background: `linear-gradient(160deg, ${navy} 0%, #1e40af 100%)`,
        display: 'flex', flexDirection: 'column', justifyContent: 'center',
        padding: '60px 48px', position: 'relative', overflow: 'hidden',
        minHeight: '100vh',
      }}
        className="auth-left-panel"
      >
        {/* Decorative circles */}
        <div style={{ position: 'absolute', top: '-80px', right: '-80px', width: '300px', height: '300px', borderRadius: '50%', background: 'rgba(255,255,255,0.04)', pointerEvents: 'none' }} />
        <div style={{ position: 'absolute', bottom: '-60px', left: '-60px', width: '240px', height: '240px', borderRadius: '50%', background: 'rgba(255,255,255,0.04)', pointerEvents: 'none' }} />
        <div style={{ position: 'absolute', inset: 0, backgroundImage: 'radial-gradient(circle, rgba(255,255,255,0.06) 1px, transparent 1px)', backgroundSize: '24px 24px', pointerEvents: 'none' }} />

        <div style={{ position: 'relative', zIndex: 1 }}>
          <div style={{ fontSize: '48px', marginBottom: '16px' }}>🏛️</div>
          <h1 style={{ color: '#fff', fontSize: '2rem', fontWeight: '900', margin: '0 0 12px', lineHeight: 1.2 }}>
            EcoTracker<br />
            <span style={{ color: '#6ee7b7' }}>Gov Portal</span>
          </h1>
          <p style={{ color: '#bfdbfe', fontSize: '14px', lineHeight: 1.7, marginBottom: '36px' }}>
            The official Smart City environmental reporting system. Secure, transparent, and built for citizens.
          </p>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            {['🔒 256-bit encrypted & secure', '🗺️ Real-time geo-tagged reports', '🤖 AI-powered auto-categorization', '🏆 Community leaderboard & badges'].map(item => (
              <div key={item} style={{ display: 'flex', alignItems: 'center', gap: '10px', color: '#a5f3fc', fontSize: '13px', fontWeight: '500' }}>
                <span style={{ background: 'rgba(255,255,255,0.1)', borderRadius: '6px', padding: '2px 8px' }}>{item}</span>
              </div>
            ))}
          </div>

          <div style={{ marginTop: '48px', padding: '16px', background: 'rgba(255,255,255,0.07)', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.12)' }}>
            <div style={{ color: '#6ee7b7', fontSize: '11px', fontWeight: '700', letterSpacing: '1px', textTransform: 'uppercase', marginBottom: '6px' }}>System Status</div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#fff', fontSize: '13px' }}>
              <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#4ade80', boxShadow: '0 0 8px #4ade80', display: 'inline-block' }} />
              All systems operational
            </div>
          </div>
        </div>
      </div>

      {/* ── Right Panel ── */}
      <div style={{
        flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center',
        padding: '40px 24px', position: 'relative', zIndex: 1,
      }}>
        <div style={{
          width: '100%', maxWidth: '420px',
          background: 'rgba(255,255,255,0.72)',
          backdropFilter: 'blur(20px)', WebkitBackdropFilter: 'blur(20px)',
          borderRadius: '24px', padding: '44px 40px',
          border: '1px solid rgba(255,255,255,0.9)',
          boxShadow: '0 20px 60px rgba(30,58,138,0.12), 0 4px 16px rgba(0,0,0,0.06)',
        }}>
          {/* Badge */}
          <div style={{
            display: 'inline-flex', alignItems: 'center', gap: '6px',
            background: '#eff6ff', color: navy, borderRadius: '999px',
            padding: '5px 14px', fontSize: '11px', fontWeight: '700',
            border: '1px solid #bfdbfe', marginBottom: '20px', letterSpacing: '0.5px',
          }}>
            🔐 Secure Citizen Authentication
          </div>

          <h2 style={{ fontSize: '1.7rem', fontWeight: '900', color: navy, margin: '0 0 4px' }}>Welcome Back</h2>
          <p style={{ color: slate, fontSize: '13px', margin: '0 0 28px' }}>Sign in to access your municipal dashboard.</p>

          {error && (
            <div style={{ background: '#fef2f2', border: '1px solid #fecaca', borderRadius: '10px', padding: '12px 16px', color: '#dc2626', fontSize: '13px', marginBottom: '20px', display: 'flex', gap: '8px' }}>
              ⚠️ {error}
            </div>
          )}

          <form onSubmit={handleLogin} style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
            <div>
              <label style={labelStyle}>Registered Email</label>
              <input
                type="email" value={email} required
                placeholder="name@example.com"
                onFocus={() => setFocusField('email')}
                onBlur={() => setFocusField('')}
                onChange={e => setEmail(e.target.value)}
                style={inputStyle(focusField === 'email')}
              />
            </div>

            <div>
              <label style={labelStyle}>Secure Password</label>
              <div style={{ position: 'relative' }}>
                <input
                  type={showPass ? 'text' : 'password'} value={password} required
                  placeholder="Enter your password"
                  onFocus={() => setFocusField('password')}
                  onBlur={() => setFocusField('')}
                  onChange={e => setPassword(e.target.value)}
                  style={{ ...inputStyle(focusField === 'password'), paddingRight: '48px' }}
                />
                <button type="button" onClick={() => setShowPass(!showPass)}
                  style={{ position: 'absolute', right: '12px', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', fontSize: '16px', color: slate }}>
                  {showPass ? '🙈' : '👁️'}
                </button>
              </div>
            </div>

            <button type="submit" disabled={loading} style={{
              background: loading ? '#94a3b8' : `linear-gradient(135deg, ${navy}, #1e40af)`,
              color: '#fff', border: 'none', padding: '14px', borderRadius: '12px',
              fontWeight: '800', fontSize: '15px', cursor: loading ? 'not-allowed' : 'pointer',
              transition: 'transform 0.2s, box-shadow 0.2s',
              boxShadow: loading ? 'none' : `0 4px 20px ${navy}44`,
            }}
              onMouseEnter={e => !loading && (e.currentTarget.style.transform = 'translateY(-2px)')}
              onMouseLeave={e => (e.currentTarget.style.transform = 'translateY(0)')}
            >
              {loading ? '⏳ Authenticating...' : '🔐 Authorize Access'}
            </button>
          </form>

          {/* Security footer */}
          <div style={{ marginTop: '20px', padding: '10px 14px', background: '#f0fdf4', borderRadius: '8px', border: '1px solid #bbf7d0', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span>🔒</span>
            <span style={{ color: emerald, fontSize: '11px', fontWeight: '600' }}>256-bit encrypted. Official Municipal System.</span>
          </div>

          <div style={{ textAlign: 'center', marginTop: '20px', color: slate, fontSize: '13px' }}>
            Not registered yet?{' '}
            <Link to="/register" style={{ color: navy, fontWeight: '700', textDecoration: 'none' }}>Create Citizen Profile →</Link>
          </div>
        </div>
      </div>

      <style>{`
        @media (max-width: 768px) {
          .auth-left-panel { display: none !important; }
        }
      `}</style>
    </div>
  );
};

export default Login;