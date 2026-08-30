import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/useAuth';
import ParticleBlobs from '../components/ParticleBlobs';

const navy    = '#1e3a8a';
const emerald = '#059669';
const slate   = '#475569';

const inputStyle = (focused) => ({
  width: '100%', padding: '14px 18px', fontSize: '16px',
  border: `2px solid ${focused ? emerald : '#e2e8f0'}`,
  borderRadius: '12px', outline: 'none', background: 'rgba(255,255,255,0.85)',
  color: '#0f172a', transition: 'border-color 0.2s', backdropFilter: 'blur(4px)',
  boxSizing: 'border-box',
});

const labelStyle = {
  fontSize: '13px', fontWeight: '700', color: navy,
  textTransform: 'uppercase', letterSpacing: '0.7px', marginBottom: '8px', display: 'block',
};

const getStrength = (pw) => {
  let s = 0;
  if (pw.length >= 8)          s++;
  if (/[A-Z]/.test(pw))        s++;
  if (/[a-z]/.test(pw))        s++;
  if (/\d/.test(pw))           s++;
  if (/[^A-Za-z0-9]/.test(pw)) s++;
  return s;
};
const LABELS  = ['', 'Very Weak', 'Weak', 'Fair', 'Strong', 'Very Strong'];
const COLORS  = ['', '#dc2626', '#f59e0b', '#eab308', '#059669', '#16a34a'];

const DotGrid = () => (
  <div style={{
    position: 'fixed', inset: 0, zIndex: 0, pointerEvents: 'none',
    backgroundImage: 'radial-gradient(circle, #1e3a8a18 1px, transparent 1px)',
    backgroundSize: '28px 28px',
  }} />
);

const Register = () => {
  const [step, setStep]             = useState(1);
  const [name, setName]             = useState('');
  const [email, setEmail]           = useState('');
  const [password, setPassword]     = useState('');
  const [showPass, setShowPass]     = useState(false);
  const [error, setError]           = useState('');
  const [loading, setLoading]       = useState(false);
  const [focusField, setFocusField] = useState('');
  const [success, setSuccess]       = useState(false);
  const [citizenId, setCitizenId]   = useState('');
  const navigate = useNavigate();
  const { register } = useAuth();

  const strength = getStrength(password);

  const calculateProgress = () => {
    let p = 0;
    if (name.trim().length >= 2) p += 25;
    if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) p += 25;
    if (step === 2) {
      if (password.length >= 8) p += 25;
      if (/(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}/.test(password)) p += 25;
    }
    return p;
  };

  const progressPercent = calculateProgress();

  const handleStep1 = (e) => {
    e.preventDefault();
    if (!name.trim() || !email.trim()) return;
    setError('');
    setStep(2);
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setError('');
    if (!/(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}/.test(password)) {
      setError('Password must be 8+ characters with uppercase, lowercase, and a number.');
      return;
    }
    setLoading(true);
    try {
      await register(name, email, password);
      const id = 'ECO-' + Math.random().toString(36).substring(2, 8).toUpperCase();
      setCitizenId(id);
      setSuccess(true);
    } catch (err) {
      setError(err.message || 'Registration failed. Please try again.');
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

      {/* ── Left Panel ── */}
      <div className="auth-left-panel" style={{
        flex: '0 0 42%', background: `linear-gradient(160deg, ${navy} 0%, #065f46 100%)`,
        display: 'flex', flexDirection: 'column', justifyContent: 'center',
        padding: '60px 48px', position: 'relative', overflow: 'hidden', minHeight: '100vh',
      }}>
        <div style={{ position: 'absolute', top: '-80px', right: '-80px', width: '300px', height: '300px', borderRadius: '50%', background: 'rgba(255,255,255,0.04)', pointerEvents: 'none' }} />
        <div style={{ position: 'absolute', bottom: '-60px', left: '-60px', width: '240px', height: '240px', borderRadius: '50%', background: 'rgba(255,255,255,0.04)', pointerEvents: 'none' }} />
        <div style={{ position: 'absolute', inset: 0, backgroundImage: 'radial-gradient(circle, rgba(255,255,255,0.06) 1px, transparent 1px)', backgroundSize: '24px 24px', pointerEvents: 'none' }} />

        <div style={{ position: 'relative', zIndex: 1 }}>
          <div style={{ fontSize: '56px', marginBottom: '20px' }}>🌿</div>
          <h1 style={{ color: '#fff', fontSize: '2.4rem', fontWeight: '900', margin: '0 0 16px', lineHeight: 1.2 }}>
            Join the<br /><span style={{ color: '#6ee7b7' }}>EcoTracker</span><br />Community
          </h1>
          <p style={{ color: '#a7f3d0', fontSize: '16px', lineHeight: 1.8, marginBottom: '36px' }}>
            Register as an official citizen reporter and help keep your city clean, safe, and smart.
          </p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            {['📋 Official citizen record created', '📍 Drop geo-tagged issue pins', '🏆 Earn badges & climb the leaderboard', '📧 Get notified when issues are resolved'].map(item => (
              <span key={item} style={{ background: 'rgba(255,255,255,0.1)', borderRadius: '8px', padding: '8px 14px', color: '#a5f3fc', fontSize: '15px', fontWeight: '500' }}>{item}</span>
            ))}
          </div>

          {/* Step Indicator */}
          <div style={{ marginTop: '48px' }}>
            <div style={{ color: '#6ee7b7', fontSize: '12px', fontWeight: '700', letterSpacing: '1px', textTransform: 'uppercase', marginBottom: '14px' }}>Registration Progress</div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              {[1, 2].map(s => (
                <React.Fragment key={s}>
                  <div style={{
                    width: '36px', height: '36px', borderRadius: '50%', display: 'flex',
                    alignItems: 'center', justifyContent: 'center', fontWeight: '900', fontSize: '15px',
                    background: step >= s ? '#6ee7b7' : 'rgba(255,255,255,0.15)',
                    color: step >= s ? navy : '#94a3b8', transition: 'all 0.3s',
                  }}>{s}</div>
                  {s < 2 && <div style={{ flex: 1, height: '3px', background: step > s ? '#6ee7b7' : 'rgba(255,255,255,0.15)', transition: 'background 0.3s', borderRadius: '2px' }} />}
                </React.Fragment>
              ))}
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '8px' }}>
              <span style={{ color: '#a7f3d0', fontSize: '13px' }}>Personal Info</span>
              <span style={{ color: '#a7f3d0', fontSize: '13px' }}>Security</span>
            </div>
          </div>
        </div>
      </div>

      {/* ── Right Panel ── */}
      <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '40px 24px', position: 'relative', zIndex: 1 }}>
        <DotGrid />
        <ParticleBlobs color="#059669" count={30} contained />
        <div style={{
          width: '100%', maxWidth: '460px',
          background: 'rgba(255,255,255,0.76)',
          backdropFilter: 'blur(20px)', WebkitBackdropFilter: 'blur(20px)',
          borderRadius: '28px', padding: '48px 44px',
          border: '1px solid rgba(255,255,255,0.9)',
          boxShadow: '0 20px 60px rgba(30,58,138,0.12), 0 4px 16px rgba(0,0,0,0.06)',
          boxSizing: 'border-box', position: 'relative',
        }}>

          {/* ── Success Card ── */}
          {success ? (
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: '64px', marginBottom: '18px' }}>🎉</div>
              <h2 style={{ color: navy, fontWeight: '900', fontSize: '2rem', margin: '0 0 10px' }}>Welcome, {name}!</h2>
              <p style={{ color: slate, fontSize: '16px', marginBottom: '28px', lineHeight: 1.6 }}>Your citizen profile has been created successfully.</p>
              <div style={{
                background: `linear-gradient(135deg, ${navy}, #1e40af)`,
                borderRadius: '18px', padding: '24px', marginBottom: '28px',
                boxShadow: `0 8px 24px ${navy}44`, textAlign: 'left', position: 'relative', overflow: 'hidden',
              }}>
                <div style={{ position: 'absolute', top: '-20px', right: '-20px', width: '120px', height: '120px', borderRadius: '50%', background: 'rgba(255,255,255,0.05)' }} />
                <div style={{ color: '#bfdbfe', fontSize: '11px', letterSpacing: '1px', textTransform: 'uppercase', marginBottom: '10px' }}>Official Citizen ID</div>
                <div style={{ color: '#fff', fontSize: '26px', fontWeight: '900', letterSpacing: '3px', marginBottom: '14px' }}>{citizenId}</div>
                <div style={{ color: '#93c5fd', fontSize: '14px' }}>🏛️ EcoTracker Municipal Portal</div>
                <div style={{ color: '#6ee7b7', fontSize: '13px', marginTop: '6px' }}>✅ Registered: {new Date().toLocaleDateString()}</div>
              </div>
              <button onClick={() => navigate('/login')} style={{
                width: '100%', background: `linear-gradient(135deg, ${navy}, #1e40af)`,
                color: '#fff', border: 'none', padding: '16px', borderRadius: '14px',
                fontWeight: '800', fontSize: '17px', cursor: 'pointer', boxShadow: `0 4px 20px ${navy}44`,
              }}>🔐 Proceed to Login</button>
            </div>
          ) : (
            <>
              {/* Progress Bar */}
              <div style={{ marginBottom: '26px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '10px' }}>
                  <span style={{ fontSize: '13px', fontWeight: '700', color: navy, textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                    Step {step} of 2 — {step === 1 ? 'Personal Information' : 'Account Security'}
                  </span>
                  <span style={{ fontSize: '13px', color: emerald, fontWeight: '700' }}>{progressPercent}%</span>
                </div>
                <div style={{ background: '#e2e8f0', borderRadius: '999px', height: '7px', overflow: 'hidden' }}>
                  <div style={{ width: `${progressPercent}%`, height: '100%', background: `linear-gradient(90deg, ${navy}, ${emerald})`, borderRadius: '999px', transition: 'width 0.4s ease' }} />
                </div>
              </div>

              <div style={{
                display: 'inline-flex', alignItems: 'center', gap: '6px', background: '#f0fdf4',
                color: emerald, borderRadius: '999px', padding: '6px 16px', fontSize: '13px',
                fontWeight: '700', border: '1px solid #bbf7d0', marginBottom: '22px', letterSpacing: '0.5px',
              }}>📋 Citizen Registration Portal</div>

              <h2 style={{ fontSize: '2rem', fontWeight: '900', color: navy, margin: '0 0 6px' }}>
                {step === 1 ? 'Create Profile' : 'Secure Your Account'}
              </h2>
              <p style={{ color: slate, fontSize: '16px', margin: '0 0 26px', lineHeight: 1.6 }}>
                {step === 1 ? 'Enter your personal information to begin.' : 'Set a strong password to protect your account.'}
              </p>

              {error && (
                <div style={{ background: '#fef2f2', border: '1px solid #fecaca', borderRadius: '12px', padding: '14px 18px', color: '#dc2626', fontSize: '15px', marginBottom: '22px' }}>
                  ⚠️ {error}
                </div>
              )}

              {/* Step 1 */}
              {step === 1 && (
                <form onSubmit={handleStep1} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                  <div>
                    <label style={labelStyle}>Legal Full Name</label>
                    <input type="text" value={name} required placeholder="e.g. Soubhadra Ghosh"
                      onFocus={() => setFocusField('name')} onBlur={() => setFocusField('')}
                      onChange={e => setName(e.target.value)} style={inputStyle(focusField === 'name')} />
                  </div>
                  <div>
                    <label style={labelStyle}>Email Address</label>
                    <input type="email" value={email} required placeholder="name@example.com"
                      onFocus={() => setFocusField('email')} onBlur={() => setFocusField('')}
                      onChange={e => setEmail(e.target.value)} style={inputStyle(focusField === 'email')} />
                  </div>
                  <button type="submit" style={{
                    background: `linear-gradient(135deg, ${navy}, #1e40af)`, color: '#fff', border: 'none',
                    padding: '16px', borderRadius: '14px', fontWeight: '800', fontSize: '17px',
                    cursor: 'pointer', boxShadow: `0 4px 20px ${navy}44`,
                  }}>Continue to Security →</button>
                </form>
              )}

              {/* Step 2 */}
              {step === 2 && (
                <form onSubmit={handleRegister} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                  <div>
                    <label style={labelStyle}>Create Password</label>
                    <div style={{ position: 'relative' }}>
                      <input type={showPass ? 'text' : 'password'} value={password} required
                        placeholder="Minimum 8 characters"
                        onFocus={() => setFocusField('pass')} onBlur={() => setFocusField('')}
                        onChange={e => setPassword(e.target.value)}
                        style={{ ...inputStyle(focusField === 'pass'), paddingRight: '52px' }} />
                      <button type="button" onClick={() => setShowPass(!showPass)}
                        style={{ position: 'absolute', right: '14px', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', fontSize: '18px', color: slate }}>
                        {showPass ? '🙈' : '👁️'}
                      </button>
                    </div>

                    {password && (
                      <div style={{ marginTop: '12px' }}>
                        <div style={{ display: 'flex', gap: '5px', marginBottom: '6px' }}>
                          {[1, 2, 3, 4, 5].map(s => (
                            <div key={s} style={{ flex: 1, height: '6px', borderRadius: '999px', background: s <= strength ? COLORS[strength] : '#e2e8f0', transition: 'background 0.3s' }} />
                          ))}
                        </div>
                        <div style={{ fontSize: '13px', color: COLORS[strength], fontWeight: '700' }}>{LABELS[strength]} password</div>
                      </div>
                    )}

                    <div style={{ marginTop: '12px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                      {[
                        [/^.{8,}$/, '8+ characters'],
                        [/[A-Z]/, 'Uppercase letter'],
                        [/[a-z]/, 'Lowercase letter'],
                        [/\d/, 'Number (0-9)'],
                      ].map(([rule, label]) => (
                        <div key={label} style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '14px', color: rule.test(password) ? emerald : '#94a3b8', fontWeight: rule.test(password) ? '600' : '400' }}>
                          <span>{rule.test(password) ? '✅' : '○'}</span> {label}
                        </div>
                      ))}
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: '12px' }}>
                    <button type="button" onClick={() => setStep(1)} style={{
                      flex: '0 0 auto', background: '#f1f5f9', color: navy, border: 'none',
                      padding: '16px 22px', borderRadius: '14px', fontWeight: '700', fontSize: '16px', cursor: 'pointer',
                    }}>← Back</button>
                    <button type="submit" disabled={loading || strength < 3} style={{
                      flex: 1, background: loading || strength < 3 ? '#94a3b8' : `linear-gradient(135deg, ${emerald}, #16a34a)`,
                      color: '#fff', border: 'none', padding: '16px', borderRadius: '14px',
                      fontWeight: '800', fontSize: '17px', cursor: loading || strength < 3 ? 'not-allowed' : 'pointer',
                      boxShadow: strength >= 3 ? `0 4px 20px ${emerald}44` : 'none',
                    }}>
                      {loading ? '⏳ Registering...' : '✅ Create Profile'}
                    </button>
                  </div>
                </form>
              )}

              <div style={{ textAlign: 'center', marginTop: '22px', color: slate, fontSize: '15px' }}>
                Already have a profile?{' '}
                <Link to="/login" style={{ color: navy, fontWeight: '800', textDecoration: 'none' }}>Login here →</Link>
              </div>
            </>
          )}
        </div>
      </div>

      <style>{`
        @media (max-width: 768px) {
          .auth-left-panel { display: none !important; }
        }
        @media (max-width: 480px) {
          div[style*="padding: '48px 44px'"] { padding: 28px 20px !important; }
        }
      `}</style>
    </div>
  );
};

export default Register;