import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/useAuth';
import { issueService } from '../services/issueService';

const Landing = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [currentTime, setCurrentTime] = useState(new Date());
  const [impact, setImpact] = useState(null);

  // Live Dynamic Clock
  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    issueService.getPublicImpact().then(setImpact).catch(() => setImpact(null));
  }, []);

  const handleAccess = () => {
    if (user) {
      navigate('/home');
    } else {
      navigate('/login');
    }
  };

  return (
    <div className="landing-wrapper gov-theme">
      {/* Official Top Banner */}
      <div className="gov-official-banner">
        <div>
          <span className="live-indicator"></span>
          <strong>CivicEnviro System</strong> | Official Portal Operational
        </div>
        <div>
          SYSTEM TIME: {currentTime.toLocaleTimeString()}
        </div>
      </div>

      {/* Hero Section */}
      <section className="hero-pro">
        <div className="hero-badge-gov">
          🏛️ Municipal Environmental Infrastructure
        </div>

        <h1 className="hero-heading">CivicEnviro Portal</h1>
        
        <p className="hero-description">
          The official digital infrastructure for municipal environmental reporting. 
          Submit geographic hazard data, track municipal responses in real-time, and maintain 
          community safety standards.
        </p>
        
        <div className="hero-actions-container">
          <button onClick={handleAccess} className="btn-gov-primary">
            {user ? 'Enter Secure Dashboard' : 'Authenticate to Report'}
          </button>
          {!user && (
             <Link to="/register" className="btn-gov-secondary">
               Citizen Registration
             </Link>
          )}
        </div>

        {/* Live Metrics Overlay */}
        <div className="metrics-bar">
          <div className="metric-box">
            <span className="metric-number">{impact?.totalReports ?? '—'}</span>
            <span className="metric-label">Reports Logged</span>
          </div>
          <div className="metric-divider"></div>
          <div className="metric-box">
            <span className="metric-number">{impact ? `${impact.resolutionRate}%` : '—'}</span>
            <span className="metric-label">Resolution Rate</span>
          </div>
          <div className="metric-divider"></div>
          <div className="metric-box">
            <span className="metric-number">{impact?.averageResolutionHours ?? '—'} h</span>
            <span className="metric-label">Avg. Resolution Time</span>
          </div>
        </div>
      </section>

      {impact && (
        <section style={{ maxWidth: '1040px', margin: '28px auto', padding: '24px', background: '#fff', borderRadius: '16px', boxShadow: '0 8px 24px rgba(15, 23, 42, 0.12)' }}>
          <h2 style={{ margin: '0 0 16px', color: '#0f5132' }}>Community impact dashboard</h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '14px' }}>
            <div><strong style={{ fontSize: '26px' }}>{impact.resolvedThisMonth}</strong><br />Resolved this month</div>
            <div><strong style={{ fontSize: '26px' }}>{impact.averageResolutionHours ?? '—'}</strong><br />Average hours to resolve</div>
            <div><strong>Category trends</strong><br />{Object.entries(impact.categoryTrends).map(([name, count]) => `${name}: ${count}`).join(' · ') || 'No reports yet'}</div>
            <div><strong>Top hotspots</strong><br />{impact.hotspots.map((spot) => `${spot.area} (${spot.reports})`).join(' · ') || 'No reports yet'}</div>
          </div>
        </section>
      )}

      {/* Ticker Banner */}
      <div className="ticker-banner">
        <div className="ticker-label">Live Dispatch Status</div>
        <div className="ticker-scroll-wrapper">
          <div className="ticker-scroll">
            {impact?.hotspots?.length
              ? impact.hotspots.map((spot) => <span key={spot.area}>{spot.area}: {spot.reports} reports</span>)
              : <span>No active hotspot data available yet.</span>}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Landing;
