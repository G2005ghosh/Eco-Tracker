import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/useAuth';

const Landing = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [currentTime, setCurrentTime] = useState(new Date());

  // Live Dynamic Clock
  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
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
            <span className="metric-number">24/7</span>
            <span className="metric-label">Monitoring Active</span>
          </div>
          <div className="metric-divider"></div>
          <div className="metric-box">
            <span className="metric-number">98.4%</span>
            <span className="metric-label">Resolution Rate</span>
          </div>
          <div className="metric-divider"></div>
          <div className="metric-box">
            <span className="metric-number">&lt; 15m</span>
            <span className="metric-label">Avg. Dispatch Time</span>
          </div>
        </div>
      </section>

      {/* Ticker Banner */}
      <div className="ticker-banner">
        <div className="ticker-label">Live Dispatch Status</div>
        <div className="ticker-scroll-wrapper">
          <div className="ticker-scroll">
            <span>Surampalem Precinct: Systems Operational</span>
            <span>Andhra Pradesh Environmental Monitoring Active</span>
            <span>Real-time Geographic Hazard Tracking Active</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Landing;