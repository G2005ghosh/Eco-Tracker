import React, { useState, useEffect } from 'react';
import { adminService } from '../../services/adminService';
import { issueService } from '../../services/issueService';

const IssueTable = () => {
  const [issues, setIssues] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Filters & Search
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [categoryFilter, setCategoryFilter] = useState('All');

  // Modal State for Status Update / Admin Note
  const [selectedIssue, setSelectedIssue] = useState(null);
  const [newStatus, setNewStatus] = useState('');
  const [adminNote, setAdminNote] = useState('');
  const [isUpdating, setIsUpdating] = useState(false);

  // Image Preview Modal
  const [previewPhoto, setPreviewPhoto] = useState(null);

  useEffect(() => {
    fetchIssues();
  }, []);

  const fetchIssues = async () => {
    try {
      setLoading(true);
      setError(null);
      // Fetch via adminService or fallback to issueService
      const data = adminService?.getAllIssues 
        ? await adminService.getAllIssues() 
        : await issueService.getAllIssues();
      
      setIssues(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error('Failed to load issues for admin table:', err);
      setError(err.message || 'Failed to fetch issues');
    } finally {
      setLoading(false);
    }
  };

  // Status Badge Colors
  const getStatusBadge = (status) => {
    const s = status?.toLowerCase();
    if (s === 'resolved') return { background: '#dcfce7', color: '#15803d', label: 'Resolved' };
    if (s === 'in progress') return { background: '#dbeafe', color: '#1d4ed8', label: 'In Progress' };
    return { background: '#fef3c7', color: '#b45309', label: 'Pending' };
  };

  // Severity Colors
  const getSeverityBadge = (severity) => {
    const s = severity?.toLowerCase();
    if (s === 'critical') return { background: '#fef2f2', color: '#dc2626' };
    if (s === 'high') return { background: '#fff7ed', color: '#ea580c' };
    if (s === 'medium') return { background: '#fefce8', color: '#ca8a04' };
    return { background: '#f0fdf4', color: '#16a34a' };
  };

  // Filter Issues
  const filteredIssues = issues.filter(issue => {
    const matchesSearch = 
      issue.title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      issue.category?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (issue._id || issue.id)?.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesStatus = statusFilter === 'All' || issue.status === statusFilter;
    const matchesCategory = categoryFilter === 'All' || issue.category === categoryFilter;

    return matchesSearch && matchesStatus && matchesCategory;
  });

  // Open Status Update Modal
  const handleOpenStatusModal = (issue) => {
    setSelectedIssue(issue);
    setNewStatus(issue.status || 'In Progress');
    setAdminNote(issue.adminNote || '');
  };

  // Save Status & Note to API
  const handleSaveStatus = async (e) => {
    e.preventDefault();
    if (!selectedIssue) return;

    try {
      setIsUpdating(true);
      const issueId = selectedIssue._id || selectedIssue.id;

      if (adminService?.updateIssueStatus) {
        await adminService.updateIssueStatus(issueId, newStatus, adminNote);
      } else {
        await issueService.updateStatus(issueId, newStatus, adminNote);
      }

      // Update Local State
      setIssues(prev =>
        prev.map(item =>
          (item._id === issueId || item.id === issueId)
            ? { ...item, status: newStatus, adminNote }
            : item
        )
      );

      setSelectedIssue(null);
    } catch (err) {
      alert('Failed to update status: ' + err.message);
    } finally {
      setIsUpdating(false);
    }
  };

  // Delete Issue
  const handleDelete = async (issueId) => {
    if (!window.confirm('Are you sure you want to delete this report? This action cannot be undone.')) return;

    try {
      if (adminService?.deleteIssue) {
        await adminService.deleteIssue(issueId);
      } else {
        await issueService.deleteIssue?.(issueId);
      }

      setIssues(prev => prev.filter(item => item._id !== issueId && item.id !== issueId));
    } catch (err) {
      alert('Failed to delete report: ' + err.message);
    }
  };

  if (loading) {
    return <div style={{ padding: '2rem', textAlign: 'center', color: '#64748b' }}>⌛ Loading administrative table...</div>;
  }

  return (
    <div className="admin-table-container" style={{ background: '#ffffff', borderRadius: '12px', padding: '1.5rem', boxShadow: '0 2px 10px rgba(0,0,0,0.04)' }}>
      
      {/* Table Controls / Filters Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', marginBottom: '1.5rem' }}>
        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', flex: 1 }}>
          <input
            type="text"
            placeholder="🔍 Search title, ID, or category..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            style={{ padding: '8px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', minWidth: '240px', fontSize: '0.9rem' }}
          />

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            style={{ padding: '8px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.9rem' }}
          >
            <option value="All">All Statuses</option>
            <option value="Pending">Pending</option>
            <option value="In Progress">In Progress</option>
            <option value="Resolved">Resolved</option>
          </select>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            style={{ padding: '8px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.9rem' }}
          >
            <option value="All">All Categories</option>
            <option value="Waste">Waste / Dumping</option>
            <option value="Infrastructure">Infrastructure</option>
            <option value="Water">Water Leak</option>
            <option value="Public Property">Public Property</option>
          </select>
        </div>

        <button 
          onClick={fetchIssues} 
          style={{ padding: '8px 16px', background: '#f1f5f9', border: '1px solid #cbd5e1', borderRadius: '8px', cursor: 'pointer', fontWeight: '600' }}
        >
          🔄 Refresh Data
        </button>
      </div>

      {error && (
        <div style={{ padding: '12px', background: '#fef2f2', color: '#dc2626', borderRadius: '8px', marginBottom: '1rem' }}>
          {error}
        </div>
      )}

      {/* Main Table */}
      <div style={{ overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.9rem' }}>
          <thead>
            <tr style={{ background: '#f8fafc', borderBottom: '2px solid #e2e8f0', color: '#475569' }}>
              <th style={{ padding: '12px' }}>Photo</th>
              <th style={{ padding: '12px' }}>Title & ID</th>
              <th style={{ padding: '12px' }}>Category</th>
              <th style={{ padding: '12px' }}>Severity</th>
              <th style={{ padding: '12px' }}>Status</th>
              <th style={{ padding: '12px' }}>Date</th>
              <th style={{ padding: '12px', textAlign: 'right' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredIssues.length > 0 ? (
              filteredIssues.map((issue) => {
                const statusStyle = getStatusBadge(issue.status);
                const severityStyle = getSeverityBadge(issue.severity);
                const issueId = issue._id || issue.id;

                return (
                  <tr key={issueId} style={{ borderBottom: '1px solid #f1f5f9' }}>
                    
                    {/* Incident Thumbnail */}
                    <td style={{ padding: '12px' }}>
                      {issue.imageUrl ? (
                        <img
                          src={issue.imageUrl}
                          alt={issue.title}
                          onClick={() => setPreviewPhoto(issue.imageUrl)}
                          style={{ width: '44px', height: '44px', objectFit: 'cover', borderRadius: '6px', cursor: 'pointer', border: '1px solid #e2e8f0' }}
                        />
                      ) : (
                        <div style={{ width: '44px', height: '44px', background: '#f1f5f9', borderRadius: '6px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#94a3b8', fontSize: '10px' }}>
                          No Photo
                        </div>
                      )}
                    </td>

                    {/* Title & Short ID */}
                    <td style={{ padding: '12px' }}>
                      <strong style={{ color: '#0f172a', display: 'block' }}>{issue.title}</strong>
                      <small style={{ color: '#64748b', fontFamily: 'monospace' }}>ID: {issueId?.slice(-6)}</small>
                    </td>

                    {/* Category */}
                    <td style={{ padding: '12px', color: '#334155' }}>
                      🏷️ {issue.category}
                    </td>

                    {/* Severity Badge */}
                    <td style={{ padding: '12px' }}>
                      <span style={{ padding: '4px 8px', borderRadius: '6px', fontSize: '0.8rem', fontWeight: '700', background: severityStyle.background, color: severityStyle.color }}>
                        {issue.severity}
                      </span>
                    </td>

                    {/* Status Badge */}
                    <td style={{ padding: '12px' }}>
                      <span style={{ padding: '4px 10px', borderRadius: '20px', fontSize: '0.8rem', fontWeight: '700', background: statusStyle.background, color: statusStyle.color }}>
                        {statusStyle.label}
                      </span>
                    </td>

                    {/* Date */}
                    <td style={{ padding: '12px', color: '#64748b' }}>
                      {issue.createdAt ? issue.createdAt.split('T')[0] : (issue.date || 'N/A')}
                    </td>

                    {/* Actions */}
                    <td style={{ padding: '12px', textAlign: 'right' }}>
                      <button
                        onClick={() => handleOpenStatusModal(issue)}
                        style={{ padding: '6px 12px', marginRight: '6px', background: '#2563eb', color: '#fff', border: 'none', borderRadius: '6px', cursor: 'pointer', fontSize: '0.8rem', fontWeight: '600' }}
                      >
                        ⚙️ Update
                      </button>
                      <button
                        onClick={() => handleDelete(issueId)}
                        style={{ padding: '6px 10px', background: '#fef2f2', color: '#dc2626', border: '1px solid #fecaca', borderRadius: '6px', cursor: 'pointer', fontSize: '0.8rem' }}
                      >
                        🗑️
                      </button>
                    </td>

                  </tr>
                );
              })
            ) : (
              <tr>
                <td colSpan="7" style={{ padding: '2rem', textAlign: 'center', color: '#64748b' }}>
                  No reports matched your filters.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* --- STATUS UPDATE MODAL --- */}
      {selectedIssue && (
        <div className="modal-overlay">
          <div className="modal-content" style={{ maxWidth: '480px' }}>
            <div className="modal-header">
              <h3>⚙️ Update Report Status</h3>
              <button className="btn-close" onClick={() => setSelectedIssue(null)}>✕</button>
            </div>

            <form onSubmit={handleSaveStatus} className="modal-form">
              <p style={{ margin: '0 0 12px 0', fontSize: '0.9rem', color: '#475569' }}>
                Updating status for: <strong>{selectedIssue.title}</strong>
              </p>

              <label>Select New Status</label>
              <select
                value={newStatus}
                onChange={(e) => setNewStatus(e.target.value)}
                style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #cbd5e1', marginBottom: '14px' }}
              >
                <option value="Pending">🟡 Pending Triage</option>
                <option value="In Progress">🔵 In Progress / Team Dispatched</option>
                <option value="Resolved">🟢 Resolved / Cleared</option>
              </select>

              <label>Official Response Note (Visible to Citizen)</label>
              <textarea
                rows="3"
                placeholder="e.g. Sanitation crew dispatched. Area cleared on July 30."
                value={adminNote}
                onChange={(e) => setAdminNote(e.target.value)}
                style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #cbd5e1', marginBottom: '16px', fontSize: '0.9rem' }}
              ></textarea>

              <div className="form-actions" style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
                <button type="button" className="btn-cancel" onClick={() => setSelectedIssue(null)}>
                  Cancel
                </button>
                <button type="submit" className="btn-submit" disabled={isUpdating}>
                  {isUpdating ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* --- PHOTO PREVIEW MODAL --- */}
      {previewPhoto && (
        <div className="modal-overlay" onClick={() => setPreviewPhoto(null)}>
          <div className="modal-content" style={{ maxWidth: '550px' }} onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3>📷 Evidence Photo</h3>
              <button className="btn-close" onClick={() => setPreviewPhoto(null)}>✕</button>
            </div>
            <img src={previewPhoto} alt="Evidence" style={{ width: '100%', borderRadius: '8px', maxHeight: '420px', objectFit: 'contain' }} />
          </div>
        </div>
      )}

    </div>
  );
};

export default IssueTable;