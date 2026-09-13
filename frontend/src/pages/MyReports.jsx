import React, { useState, useEffect } from 'react';
import issueService from '../services/issueService';
import BadgePanel from '../components/BadgePanel';
import { useAuth } from '../context/useAuth';

const MyReports = () => {
    const { user } = useAuth();
    const [reports, setReports] = useState([]);
    const [notifications, setNotifications] = useState([]);
    const [loading, setLoading] = useState(true);
    const [activeFilter, setActiveFilter] = useState('All');

    // Support nested user objects if present
    const userRole = (user?.role || '').toLowerCase();
    const isAdmin = userRole.includes('admin') || user?.isAdmin;

    const handleDelete = async (issueId) => {
        if (!window.confirm('Are you sure you want to delete this report? This action cannot be undone.')) return;
        try {
            await issueService.deleteIssue(issueId);
            setReports(reports.filter(r => (r._id || r.id) !== issueId));
        } catch (err) {
            console.error('Delete failed:', err);
            alert('Failed to delete report');
        }
    };

    useEffect(() => {
        const fetchReports = async () => {
            setLoading(true);
            try {
                let data = [];
                const notificationData = await issueService.getNotifications();
                setNotifications(Array.isArray(notificationData) ? notificationData : []);

                if (isAdmin) {
                    // 1. If Admin/Super Admin, fetch ALL community reports
                    data = await issueService.getAllIssues();
                } else {
                    // Citizens only see reports they created.
                    data = await issueService.getUserReports();
                }

                // Standardize array parsing
                if (Array.isArray(data)) {
                    setReports(data);
                } else if (data && Array.isArray(data.issues)) {
                    setReports(data.issues);
                } else {
                    setReports([]);
                }

            } catch (error) {
                console.error("Failed to load reports:", error);
                setReports([]);
            } finally {
                setLoading(false);
            }
        };

        fetchReports();
    }, [isAdmin]);

    // Calculate dynamic stats
    const totalFiled = reports.length;
    const activeInProgress = reports.filter(r => {
        const s = (r.status || '').toLowerCase();
        return s === 'in progress' || s === 'pending';
    }).length;

    const resolvedCount = reports.filter(r => {
        return (r.status || '').toLowerCase() === 'resolved';
    }).length;

    // Filter reports based on active tab
    const filteredReports = reports.filter(report => {
        if (activeFilter === 'All') return true;
        return (report.status || '').toLowerCase() === activeFilter.toLowerCase();
    });

    return (
        <div className="my-reports-page" style={{ maxWidth: '1100px', margin: '0 auto', padding: '24px', fontFamily: 'system-ui, sans-serif' }}>
            {/* Header Section */}
            <div className="reports-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '24px' }}>
                <div>
                    <span style={{ background: '#e6f4ea', color: '#137333', padding: '4px 12px', borderRadius: '16px', fontSize: '15px', fontWeight: '600' }}>
                        🌱 Citizen Portal {isAdmin && "(Admin Mode)"}
                    </span>
                    <h1 style={{ fontSize: '28px', fontWeight: 'bold', margin: '8px 0 4px 0', color: '#1a1a1a' }}>
                        {isAdmin ? "All Submitted Reports" : "My Submitted Reports"}
                    </h1>
                    <p style={{ color: '#666', fontSize: '15px', margin: 0 }}>
                        Track progress, view city responses, and manage environmental contributions.
                    </p>
                </div>
                
                <div className="user-card-sm" style={{ background: '#f8f9fa', border: '1px solid #e0e0e0', borderRadius: '8px', padding: '12px 16px', textAlign: 'right' }}>
                    <p style={{ fontSize: '11px', color: '#888', margin: 0, textTransform: 'uppercase', letterSpacing: '0.5px' }}>Reporter Profile</p>
                    <p style={{ fontSize: '15px', fontWeight: 'bold', color: '#333', margin: '2px 0 0 0' }}>{user?.name || 'Super Admin'}</p>
                </div>
            </div>

            {/* Gamification / Badge Panel */}
            <BadgePanel />

            {/* Stats Cards */}
            <div className="citizen-stats-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '16px', marginBottom: '24px' }}>
                <div style={{ background: '#fff', border: '1px solid #eaeaea', borderRadius: '12px', padding: '20px' }}>
                    <h2 style={{ fontSize: '32px', fontWeight: '800', margin: 0, color: '#1a1a1a' }}>{totalFiled}</h2>
                    <p style={{ color: '#666', fontSize: '15px', fontWeight: '500', margin: '4px 0 0 0' }}>Reports Filed</p>
                </div>
                <div style={{ background: '#fff', border: '1px solid #eaeaea', borderRadius: '12px', padding: '20px' }}>
                    <h2 style={{ fontSize: '32px', fontWeight: '800', margin: 0, color: '#1a73e8' }}>{activeInProgress}</h2>
                    <p style={{ color: '#666', fontSize: '15px', fontWeight: '500', margin: '4px 0 0 0' }}>Active / In Progress</p>
                </div>
                <div style={{ background: '#fff', border: '1px solid #eaeaea', borderRadius: '12px', padding: '20px' }}>
                    <h2 style={{ fontSize: '32px', fontWeight: '800', margin: 0, color: '#188038' }}>{resolvedCount}</h2>
                    <p style={{ color: '#666', fontSize: '15px', fontWeight: '500', margin: '4px 0 0 0' }}>Issues Resolved</p>
                </div>
            </div>

            {/* Filter Buttons */}
            <div className="my-reports-tabs" style={{ display: 'flex', gap: '8px', borderBottom: '1px solid #eee', paddingBottom: '12px', marginBottom: '20px' }}>
                {['All', 'Pending', 'In Progress', 'Resolved'].map((filter) => (
                    <button
                        key={filter}
                        onClick={() => setActiveFilter(filter)}
                        style={{
                            padding: '8px 16px',
                            borderRadius: '8px',
                            border: 'none',
                            fontSize: '15px',
                            fontWeight: '500',
                            cursor: 'pointer',
                            background: activeFilter === filter ? '#e8f0fe' : 'transparent',
                            color: activeFilter === filter ? '#1a73e8' : '#5f6368'
                        }}
                    >
                        {filter}
                    </button>
                ))}
            </div>

            {notifications.length > 0 && (
                <section style={{ background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: '12px', padding: '16px', marginBottom: '20px' }}>
                    <h2 style={{ margin: '0 0 10px', fontSize: '17px', color: '#1e3a8a' }}>🔔 Followed report updates</h2>
                    {notifications.slice(0, 5).map((report) => {
                        const latestUpdate = report.statusHistory?.[report.statusHistory.length - 1];
                        return (
                            <p key={report._id || report.id} style={{ margin: '8px 0', color: '#334155', fontSize: '14px' }}>
                                <strong>{report.title}</strong>: {latestUpdate?.message || `Status is ${report.status}`}
                                {' '}<span style={{ color: '#2563eb' }}>({report.status})</span>
                            </p>
                        );
                    })}
                </section>
            )}

            {/* Reports List */}
            <div className="reports-list-panel" style={{ background: '#fff', border: '1px solid #eaeaea', borderRadius: '12px', padding: '24px', minHeight: '200px' }}>
                {loading ? (
                    <p style={{ textAlign: 'center', color: '#888', fontSize: '15px' }}>Loading reports...</p>
                ) : filteredReports.length === 0 ? (
                    <div style={{ textAlign: 'center', color: '#888', padding: '30px 0' }}>
                        <p style={{ fontSize: '14px', fontWeight: '500', color: '#444' }}>No reports match the selected status filter.</p>
                    </div>
                ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                        {filteredReports.map((report) => (
                            <div className="report-list-item" key={report._id || report.id} style={{ border: '1px solid #eee', borderRadius: '8px', padding: '16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                <div>
                                    <h3 style={{ margin: '0 0 4px 0', fontSize: '16px', color: '#222' }}>{report.title || "Garbage Issue"}</h3>
                                    <span style={{ fontSize: '14px', color: '#999', marginTop: '6px', display: 'block' }}>
                                        Category: {report.category || 'Waste'} | Reported by: {report.reportedBy || report.userEmail || 'User'}
                                    </span>
                                    {report.statusHistory?.length > 0 && (
                                        <span style={{ fontSize: '13px', color: '#4b5563', marginTop: '6px', display: 'block' }}>
                                            Latest update: {report.statusHistory[report.statusHistory.length - 1].message}
                                        </span>
                                    )}
                                </div>
                                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '8px' }}>
                                    <span style={{
                                        padding: '4px 12px',
                                        borderRadius: '12px',
                                        fontSize: '15px',
                                        fontWeight: '600',
                                        background: (report.status || '').toLowerCase() === 'resolved' ? '#e6f4ea' : (report.status || '').toLowerCase() === 'in progress' ? '#e8f0fe' : '#fef7e0',
                                        color: (report.status || '').toLowerCase() === 'resolved' ? '#137333' : (report.status || '').toLowerCase() === 'in progress' ? '#1a73e8' : '#b06000'
                                    }}>
                                        {report.status || 'Pending'}
                                    </span>
                                    <button
                                        onClick={() => handleDelete(report._id || report.id)}
                                        style={{
                                            background: 'none',
                                            border: 'none',
                                            color: '#ef4444',
                                            fontSize: '13px',
                                            cursor: 'pointer',
                                            padding: '4px 8px',
                                            fontWeight: '600'
                                        }}
                                    >
                                        Delete
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
};

export default MyReports;
