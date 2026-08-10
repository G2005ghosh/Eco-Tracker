import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/useAuth';

const Landing = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('pinning');

  // 1. Array of realistic, municipal-style environmental images
  const backgrounds = [
    'https://images.unsplash.com/photo-1542601906990-b4d3fb778b09?auto=format&fit=crop&w=1920&q=80', // Lush Forest / Public Parks
    'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1920&q=80', // Clean Environment
    'https://images.unsplash.com/photo-1441974231531-c6227db76b6e?auto=format&fit=crop&w=1920&q=80'  // Sunlit Woods
  ];

  const [currentBgIndex, setCurrentBgIndex] = useState(0);

  // 2. Rotate background every 6 seconds
  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentBgIndex((prevIndex) => (prevIndex + 1) % backgrounds.length);
    }, 6000);
    return () => clearInterval(interval);
  }, [backgrounds.length]);

  const handleMapAccess = () => {
    if (!user) {
      navigate('/login');
    } else {
      navigate('/home');
    }
  };

  return (
    <div className="landing-wrapper gov-theme">
      {/* 0. OFFICIAL GOVERNMENT TRUST BANNER */}
      <div className="gov-official-banner">
        <span className="gov-banner-flag">🏛️</span>
        <span><strong>An official website of the Department of Environmental Protection</strong> | Secure Portal</span>
      </div>

      {/* 1. HERO SECTION WITH RESPONSIVE BACKGROUND */}
      <section 
        className="hero-pro"
        style={{
          // Heavier navy overlay for strict text readability (WCAG compliance)
          backgroundImage: `linear-gradient(rgba(15, 23, 42, 0.75), rgba(15, 23, 42, 0.85)), url(${backgrounds[currentBgIndex]})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          backgroundRepeat: 'no-repeat',
          width: '100%',
          transition: 'background-image 1.5s ease-in-out',
          color: '#ffffff',
        }}
      >
        <div className="hero-badge-gov">
          <span style={{ fontSize: '10px' }}>🟢</span> LIVE MUNICIPAL SYSTEM
        </div>

        <h1 className="hero-heading" style={{ color: '#ffffff' }}>
          Citizen Environmental <br /> Reporting System
        </h1>

        <p className="hero-description" style={{ color: '#f8fafc', fontWeight: '400' }}>
          The official municipal portal for residents to report, track, and resolve local environmental hazards. Work in tandem with public works to maintain community health and safety.
        </p>

        {/* High Contrast Action Buttons */}
        <div className="hero-actions-container">
          <button onClick={handleMapAccess} className="btn-gov-primary">
            {user ? 'Access Live Dashboard' : 'File a New Report'}
          </button>
          {!user && (
            <Link to="/register" className="btn-gov-secondary">
              Register Resident Account
            </Link>
          )}
        </div>

        {/* Public Service Metrics Bar */}
        <div className="metrics-bar">
          <div className="metric-box">
            <span className="metric-number" style={{ color: '#ffffff' }}>2,480+</span>
            <span className="metric-label" style={{ color: '#94a3b8' }}>Issues Resolved</span>
          </div>
          <div className="metric-divider" style={{ background: 'rgba(255,255,255,0.2)' }}></div>
          <div className="metric-box">
            <span className="metric-number" style={{ color: '#ffffff' }}>15 Mins</span>
            <span className="metric-label" style={{ color: '#94a3b8' }}>Avg Dispatch Time</span>
          </div>
          <div className="metric-divider" style={{ background: 'rgba(255,255,255,0.2)' }}></div>
          <div className="metric-box">
            <span className="metric-number" style={{ color: '#ffffff' }}>98.4%</span>
            <span className="metric-label" style={{ color: '#94a3b8' }}>Compliance Rate</span>
          </div>
        </div>
      </section>

      {/* 2. DYNAMIC LIVE ACTIVITY TICKER (Public Records Style) */}
      <div className="ticker-banner">
        <div className="ticker-label">PUBLIC RECORDS FEED</div>
        <div className="ticker-scroll">
          <span>✔️ CASE #4092: Illegal waste cleared on 4th Ave</span>
          <span>•</span>
          <span>⚠️ CASE #4093: Utility crew dispatched to North District</span>
          <span>•</span>
          <span>✔️ CASE #4094: Water main secured near City Park</span>
          <span>•</span>
          <span>📝 CASE #4095: Hazard evaluation pending on Maple St</span>
        </div>
      </div>

      {/* 3. PUBLIC SERVICES DEEP DIVE */}
      <section className="features-pro-section">
        <div className="section-header-center">
          <span className="section-tag">SYSTEM CAPABILITIES</span>
          <h2>Digital Municipal Services</h2>
          <p>Streamlined tools for civic engagement and environmental maintenance.</p>
        </div>

        <div className="feature-tabs-container">
          <div className="tab-buttons">
            <button
              className={`tab-btn ${activeTab === 'pinning' ? 'active' : ''}`}
              onClick={() => setActiveTab('pinning')}
            >
              Geographic Reporting
            </button>
            <button
              className={`tab-btn ${activeTab === 'tracking' ? 'active' : ''}`}
              onClick={() => setActiveTab('tracking')}
            >
              Status Verification
            </button>
            <button
              className={`tab-btn ${activeTab === 'verification' ? 'active' : ''}`}
              onClick={() => setActiveTab('verification')}
            >
              Administrative Oversight
            </button>
          </div>

          <div className="tab-card-display">
            {activeTab === 'pinning' && (
              <div className="tab-card-content">
                <div className="tab-card-text">
                  <h3>Precise GPS Incident Logging</h3>
                  <p>
                    Utilize the geographic information system (GIS) to pinpoint exact locations of environmental hazards. Accurate coordinate data ensures rapid dispatch of municipal crews.
                  </p>
                  <ul className="tab-check-list">
                    <li>✓ Automated spatial coordinate capture</li>
                    <li>✓ Standardized taxonomy for hazard classification</li>
                    <li>✓ Secure photographic evidence upload</li>
                  </ul>
                </div>
                <div className="tab-card-graphic">📍</div>
              </div>
            )}

            {activeTab === 'tracking' && (
              <div className="tab-card-content">
                <div className="tab-card-text">
                  <h3>Transparent Record Tracking</h3>
                  <p>
                    Monitor the lifecycle of your submitted reports. Watch statuses update from <strong style={{color: '#b91c1c'}}>Pending Investigation</strong> to <strong style={{color: '#065f46'}}>Resolved</strong> in compliance with public transparency mandates.
                  </p>
                  <ul className="tab-check-list">
                    <li>✓ Live status indicator adjustments</li>
                    <li>✓ Time-stamped resolution logs</li>
                    <li>✓ Public accountability metrics</li>
                  </ul>
                </div>
                <div className="tab-card-graphic">📋</div>
              </div>
            )}

            {activeTab === 'verification' && (
              <div className="tab-card-content">
                <div className="tab-card-text">
                  <h3>Departmental Management Console</h3>
                  <p>
                    A secure administrative interface strictly for authorized municipal supervisors to review submissions, assign field units, and manage public database records.
                  </p>
                  <ul className="tab-check-list">
                    <li>✓ Secure role-based access control (RBAC)</li>
                    <li>✓ Batch processing for municipal workflows</li>
                    <li>✓ Official verification protocols</li>
                  </ul>
                </div>
                <div className="tab-card-graphic">🏛️</div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* 4. CLASSIFICATIONS GRID */}
      <section className="categories-section">
        <h2>Official Report Classifications</h2>
        <div className="category-grid">
          <div className="category-card">
            <div className="cat-icon">⚠️</div>
            <h4>Illegal Dumping</h4>
            <p>Unauthorized disposal of solid waste, hazardous materials, or large debris.</p>
          </div>
          <div className="category-card">
            <div className="cat-icon">💧</div>
            <h4>Infrastructure Leaks</h4>
            <p>Ruptured municipal pipes, continuous runoff, or damaged main line valves.</p>
          </div>
          <div className="category-card">
            <div className="cat-icon">💡</div>
            <h4>Public Utility Damage</h4>
            <p>Non-operational street lighting, exposed wiring, or damaged utility poles.</p>
          </div>
          <div className="category-card">
            <div className="cat-icon">🌳</div>
            <h4>Foliage Hazards</h4>
            <p>Obstructive branches, fallen timber, or structural root damage affecting pathways.</p>
          </div>
        </div>
      </section>

      {/* 5. PORTAL ACCESS GATE */}
      <section className="gate-callout-section">
        {!user ? (
          <div className="gate-box-pro">
            <div className="gate-badge">AUTHENTICATION REQUIRED</div>
            <h3>Access the Citizen Portal</h3>
            <p>To submit a new environmental report or view the status of existing municipal tickets, please authenticate your resident profile.</p>
            <div className="gate-buttons">
              <Link to="/login" className="btn-gov-primary">Sign In to Portal</Link>
              <Link to="/register" className="btn-outline-dark">Create Resident Account</Link>
            </div>
          </div>
        ) : (
          <div className="gate-box-pro welcome-pro">
            <div className="gate-badge green-badge">SECURE SESSION ACTIVE</div>
            <h3>Welcome, {user.name}</h3>
            <p>Your resident portal is currently active. You may now proceed to the dashboard to file reports or review community data.</p>
            <button onClick={() => navigate('/home')} className="btn-gov-primary">
              Enter Secure Dashboard →
            </button>
          </div>
        )}
      </section>
    </div>
  );
};

export default Landing;