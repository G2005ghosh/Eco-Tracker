import React from 'react';
import { Link } from 'react-router-dom';

const NotFound = () => {
  return (
    <div style={{
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      minHeight: '70vh',
      textAlign: 'center',
      padding: '2rem'
    }}>
      <h1 style={{ fontSize: '5rem', margin: 0, color: '#2563eb' }}>404</h1>
      <h2 style={{ fontSize: '1.75rem', margin: '0.5rem 0', color: '#0f172a' }}>Page Not Found</h2>
      <p style={{ color: '#64748b', maxWidth: '400px', marginBottom: '1.5rem' }}>
        The page you are looking for might have been moved, deleted, or does not exist.
      </p>
      <Link 
        to="/home" 
        style={{
          padding: '10px 20px',
          background: '#2563eb',
          color: '#fff',
          borderRadius: '8px',
          textDecoration: 'none',
          fontWeight: '600'
        }}
      >
        🗺️ Return to Map Portal
      </Link>
    </div>
  );
};

export default NotFound;