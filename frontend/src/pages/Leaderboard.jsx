import React, { useState, useEffect } from 'react';
import { getLeaderboard } from '../services/issueService';

const BADGE_TIERS = [
  { min: 200, label: '🏆 Champion',   color: '#f59e0b', bg: '#fffbeb' },
  { min: 100, label: '🥇 Expert',     color: '#d97706', bg: '#fef3c7' },
  { min: 50,  label: '🥈 Advanced',   color: '#94a3b8', bg: '#f8fafc' },
  { min: 20,  label: '🥉 Active',     color: '#b45309', bg: '#fef9c3' },
  { min: 0,   label: '🌱 Newcomer',   color: '#16a34a', bg: '#f0fdf4' },
];

const getRank = (score) => BADGE_TIERS.find(t => score >= t.min) || BADGE_TIERS[BADGE_TIERS.length - 1];

const MEDALS = ['🥇', '🥈', '🥉'];

const Leaderboard = () => {
  const [data, setData]       = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError]     = useState('');

  useEffect(() => {
    getLeaderboard()
      .then(setData)
      .catch(() => setError('Failed to load leaderboard. Make sure you are logged in.'))
      .finally(() => setLoading(false));
  }, []);

  const top3    = data.slice(0, 3);
  const rest    = data.slice(3);
  const maxScore = data[0]?.score || 1;

  if (loading) return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '60vh' }}>
      <div style={{ textAlign: 'center' }}>
        <div style={{ fontSize: '3rem', marginBottom: '12px' }}>🏆</div>
        <p style={{ color: '#0284c7', fontWeight: '700', fontSize: '1.1rem' }}>Loading leaderboard…</p>
      </div>
    </div>
  );

  if (error) return (
    <div style={{ maxWidth: '700px', margin: '80px auto', textAlign: 'center' }}>
      <div style={{ fontSize: '3rem' }}>⚠️</div>
      <p style={{ color: '#dc2626', fontWeight: '600', marginTop: '12px' }}>{error}</p>
    </div>
  );

  return (
    <div style={{ minHeight: '100vh', background: 'linear-gradient(135deg,#e0f2fe 0%,#f0f9ff 50%,#fff 100%)', padding: '40px 20px' }}>
      <div style={{ maxWidth: '800px', margin: '0 auto' }}>

        {/* Header */}
        <div style={{ textAlign: 'center', marginBottom: '40px' }}>
          <div style={{ fontSize: '3.5rem', marginBottom: '8px' }}>🏆</div>
          <h1 style={{ margin: 0, fontSize: '2.2rem', fontWeight: '900', color: '#0f172a' }}>Community Leaderboard</h1>
          <p style={{ color: '#64748b', marginTop: '8px', fontSize: '1rem' }}>
            Top eco-warriors ranked by their contribution to a cleaner community.
          </p>
          <div style={{ display: 'flex', justifyContent: 'center', gap: '24px', marginTop: '16px', fontSize: '13px', color: '#64748b' }}>
            <span>📊 <strong>10 pts</strong> per report</span>
            <span>👍 <strong>2 pts</strong> per upvote</span>
            <span>💬 <strong>5 pts</strong> per comment</span>
          </div>
        </div>

        {/* Top 3 Podium */}
        {top3.length > 0 && (
          <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'flex-end', gap: '16px', marginBottom: '36px' }}>
            {/* 2nd place */}
            {top3[1] && (
              <div style={{ textAlign: 'center', flex: 1 }}>
                <div style={{ fontSize: '2.5rem', marginBottom: '6px' }}>{(top3[1].name || 'C').charAt(0).toUpperCase()}</div>
                <div style={{ background: '#fff', borderRadius: '16px', padding: '16px 12px', boxShadow: '0 4px 20px rgba(0,0,0,0.08)', border: '2px solid #e2e8f0' }}>
                  <div style={{ fontSize: '2rem' }}>🥈</div>
                  <div style={{ fontWeight: '800', fontSize: '15px', color: '#0f172a', marginTop: '6px' }}>{top3[1].name || 'Citizen'}</div>
                  <div style={{ fontSize: '22px', fontWeight: '900', color: '#94a3b8', marginTop: '4px' }}>{top3[1].score || 0}</div>
                  <div style={{ fontSize: '11px', color: '#64748b', marginTop: '2px' }}>pts</div>
                </div>
                <div style={{ background: '#94a3b8', height: '60px', borderRadius: '8px 8px 0 0', marginTop: '4px' }} />
              </div>
            )}
            {/* 1st place */}
            {top3[0] && (
              <div style={{ textAlign: 'center', flex: 1 }}>
                <div style={{ fontSize: '3rem', marginBottom: '6px' }}>{(top3[0].name || 'C').charAt(0).toUpperCase()}</div>
                <div style={{ background: 'linear-gradient(135deg,#fef3c7,#fffbeb)', borderRadius: '16px', padding: '20px 16px', boxShadow: '0 8px 30px rgba(245,158,11,0.3)', border: '2px solid #f59e0b' }}>
                  <div style={{ fontSize: '2.5rem' }}>🥇</div>
                  <div style={{ fontWeight: '900', fontSize: '17px', color: '#0f172a', marginTop: '6px' }}>{top3[0].name || 'Citizen'}</div>
                  <div style={{ fontSize: '30px', fontWeight: '900', color: '#f59e0b', marginTop: '4px' }}>{top3[0].score || 0}</div>
                  <div style={{ fontSize: '11px', color: '#64748b', marginTop: '2px' }}>pts</div>
                </div>
                <div style={{ background: '#f59e0b', height: '90px', borderRadius: '8px 8px 0 0', marginTop: '4px' }} />
              </div>
            )}
            {/* 3rd place */}
            {top3[2] && (
              <div style={{ textAlign: 'center', flex: 1 }}>
                <div style={{ fontSize: '2.5rem', marginBottom: '6px' }}>{(top3[2].name || 'C').charAt(0).toUpperCase()}</div>
                <div style={{ background: '#fff', borderRadius: '16px', padding: '16px 12px', boxShadow: '0 4px 20px rgba(0,0,0,0.08)', border: '2px solid #e2e8f0' }}>
                  <div style={{ fontSize: '2rem' }}>🥉</div>
                  <div style={{ fontWeight: '800', fontSize: '15px', color: '#0f172a', marginTop: '6px' }}>{top3[2].name || 'Citizen'}</div>
                  <div style={{ fontSize: '22px', fontWeight: '900', color: '#b45309', marginTop: '4px' }}>{top3[2].score || 0}</div>
                  <div style={{ fontSize: '11px', color: '#64748b', marginTop: '2px' }}>pts</div>
                </div>
                <div style={{ background: '#b45309', height: '40px', borderRadius: '8px 8px 0 0', marginTop: '4px' }} />
              </div>
            )}
          </div>
        )}

        {/* Full Leaderboard Table */}
        <div style={{ background: '#fff', borderRadius: '20px', boxShadow: '0 4px 24px rgba(0,0,0,0.07)', overflow: 'hidden', border: '1px solid #e0f2fe' }}>
          <div style={{ padding: '20px 24px', borderBottom: '1px solid #f1f5f9', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <div style={{ fontWeight: '800', fontSize: '17px', color: '#0f172a' }}>Full Rankings</div>
              <div style={{ fontSize: '13px', color: '#64748b', marginTop: '2px' }}>{data.length} community contributors</div>
            </div>
          </div>

          {data.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '60px 20px', color: '#94a3b8' }}>
              <div style={{ fontSize: '3rem', marginBottom: '12px' }}>🌱</div>
              <p style={{ fontWeight: '600' }}>No contributions yet. Be the first to report an issue!</p>
            </div>
          ) : (
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '14px' }}>
              <thead>
                <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0', color: '#64748b', fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                  {['Rank', 'Contributor', 'Badge', 'Reports', 'Upvotes', 'Comments', 'Score', 'Progress'].map(h => (
                    <th key={h} style={{ padding: '12px 16px', textAlign: 'left', fontWeight: '700' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {data.map((user, idx) => {
                  const rank      = getRank(user.score);
                  const medal     = MEDALS[idx] || `#${idx + 1}`;
                  const pct       = Math.round((user.score / maxScore) * 100);
                  return (
                    <tr key={user.id} style={{ borderBottom: '1px solid #f8fafc', transition: 'background 0.1s' }}
                      onMouseEnter={e => e.currentTarget.style.background = '#f0f9ff'}
                      onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
                      <td style={{ padding: '14px 16px', fontWeight: '800', fontSize: '16px' }}>{medal}</td>
                      <td style={{ padding: '14px 16px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                          <div style={{ width: '36px', height: '36px', borderRadius: '50%', background: 'linear-gradient(135deg,#0284c7,#38bdf8)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontWeight: '800', fontSize: '14px', flexShrink: 0 }}>
                            {(user.name || 'C').charAt(0).toUpperCase()}
                          </div>
                          <span style={{ fontWeight: '600', color: '#0f172a' }}>{user.name || 'Citizen'}</span>
                        </div>
                      </td>
                      <td style={{ padding: '14px 16px' }}>
                        <span style={{ background: rank.bg, color: rank.color, padding: '4px 10px', borderRadius: '20px', fontSize: '12px', fontWeight: '700', whiteSpace: 'nowrap' }}>
                          {rank.label}
                        </span>
                      </td>
                      <td style={{ padding: '14px 16px', fontWeight: '700', color: '#0284c7' }}>{user.reports}</td>
                      <td style={{ padding: '14px 16px', fontWeight: '700', color: '#10b981' }}>{user.upvotes}</td>
                      <td style={{ padding: '14px 16px', fontWeight: '700', color: '#f59e0b' }}>{user.comments}</td>
                      <td style={{ padding: '14px 16px' }}>
                        <span style={{ fontWeight: '900', fontSize: '16px', color: '#0f172a' }}>{user.score}</span>
                        <span style={{ fontSize: '11px', color: '#94a3b8', marginLeft: '2px' }}>pts</span>
                      </td>
                      <td style={{ padding: '14px 16px', minWidth: '120px' }}>
                        <div style={{ background: '#e0f2fe', borderRadius: '20px', height: '8px', overflow: 'hidden' }}>
                          <div style={{ width: `${pct}%`, height: '100%', background: 'linear-gradient(90deg,#0284c7,#38bdf8)', borderRadius: '20px', transition: 'width 0.5s ease' }} />
                        </div>
                        <div style={{ fontSize: '10px', color: '#94a3b8', marginTop: '2px' }}>{pct}% of top</div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
};

export default Leaderboard;
