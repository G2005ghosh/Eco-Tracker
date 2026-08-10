import React from 'react';

const Spinner = ({ label = "Loading..." }) => {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '2rem', gap: '12px' }}>
      <div className="custom-spinner"></div>
      <span style={{ fontSize: '0.9rem', color: '#64748b', fontWeight: '500' }}>{label}</span>
    </div>
  );
};

export default Spinner;