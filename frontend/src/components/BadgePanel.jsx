import React, { useEffect, useState } from 'react';
import { issueService } from '../services/issueService';

const BadgePanel = () => {
  const [stats, setStats] = useState({ reportsCount: 0, upvotesReceived: 0, commentsMade: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    issueService.getUserStats()
      .then(data => {
        setStats(data);
        setLoading(false);
      })
      .catch(err => {
        console.error("Failed to fetch user stats", err);
        setLoading(false);
      });
  }, []);

  if (loading) return null;

  const badges = [];
  
  if (stats.reportsCount >= 1) {
    badges.push({ title: '🌱 First Seed', desc: 'Submitted first report' });
  }
  if (stats.reportsCount >= 5) {
    badges.push({ title: '🌿 Green Guardian', desc: 'Submitted 5+ reports' });
  }
  if (stats.reportsCount >= 10) {
    badges.push({ title: '🌳 Eco Warrior', desc: 'Submitted 10+ reports' });
  }
  if (stats.upvotesReceived >= 5) {
    badges.push({ title: '🔥 Trend Setter', desc: 'Received 5+ upvotes' });
  }
  if (stats.commentsMade >= 5) {
    badges.push({ title: '💬 Community Voice', desc: 'Made 5+ comments' });
  }

  return (
    <div style={{ marginBottom: '30px', padding: '20px', background: '#ffffff', borderRadius: '12px', border: '1px solid #e2e8f0', boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.05)' }}>
      <h3 style={{ margin: '0 0 15px 0', color: '#1e293b' }}>🏆 Your Badges & Achievements</h3>
      
      <div style={{ display: 'flex', gap: '15px', flexWrap: 'wrap' }}>
        {badges.length > 0 ? badges.map((badge, i) => (
          <div key={i} style={{ padding: '12px 16px', background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: '8px', minWidth: '150px', textAlign: 'center' }}>
            <div style={{ fontWeight: 'bold', fontSize: '15px', color: '#166534', marginBottom: '4px' }}>{badge.title}</div>
            <div style={{ fontSize: '12px', color: '#15803d' }}>{badge.desc}</div>
          </div>
        )) : (
          <p style={{ color: '#64748b', margin: 0, fontSize: '14px' }}>No badges yet. Start reporting to earn some!</p>
        )}
      </div>
      
      <div style={{ marginTop: '20px', display: 'flex', gap: '20px', color: '#64748b', fontSize: '13px' }}>
        <div><strong>{stats.reportsCount}</strong> Reports</div>
        <div><strong>{stats.upvotesReceived}</strong> Upvotes Received</div>
        <div><strong>{stats.commentsMade}</strong> Comments Made</div>
      </div>
    </div>
  );
};

export default BadgePanel;
