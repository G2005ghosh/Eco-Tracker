import React from 'react';

const AdminStats = ({ stats }) => {
  return (
    <div className="stats-row">
      <div className="stat-card">
        <span className="stat-label">Total Reports</span>
        <h2 className="stat-number">{stats.total || 0}</h2>
      </div>
      <div className="stat-card open-border">
        <span className="stat-label">Open Issues</span>
        <h2 className="stat-number">{stats.open || 0}</h2>
      </div>
      <div className="stat-card resolved-border">
        <span className="stat-label">Resolved Issues</span>
        <h2 className="stat-number">{stats.resolved || 0}</h2>
      </div>
      <div className="stat-card user-border">
        <span className="stat-label">Total Registered Users</span>
        <h2 className="stat-number">{stats.usersCount || 0}</h2>
      </div>
    </div>
  );
};

export default AdminStats;
