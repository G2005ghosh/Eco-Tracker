import React from 'react';

const IssueCard = ({ issue, onToggleStatus }) => {
  return (
    <div className="issue-card">
      <div className="issue-card-header">
        <h4>{issue.title}</h4>
        <span className={`status-badge ${issue.status === 'Open' ? 'open' : 'resolved'}`}>
          {issue.status}
        </span>
      </div>
      <p style={{ margin: '0.3rem 0', fontSize: '0.85rem', color: '#64748b' }}>{issue.category}</p>
      <p style={{ margin: '0.5rem 0', fontSize: '0.9rem', color: '#334155' }}>{issue.description}</p>
      <button onClick={() => onToggleStatus(issue.id, issue.status)} className="btn-toggle-status">
        Mark as {issue.status === 'Open' ? 'Resolved' : 'Open'}
      </button>
    </div>
  );
};

export default IssueCard;