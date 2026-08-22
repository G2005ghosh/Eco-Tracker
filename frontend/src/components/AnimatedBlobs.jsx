import React from 'react';

const AnimatedBlobs = ({ variant = 'navy' }) => {
  const blobs = variant === 'navy'
    ? [
        { color: '#3b82f6', size: 500, top: '-15%', left: '-10%',  anim: 'blob1', dur: '16s', opacity: 0.35 },
        { color: '#059669', size: 420, top: '55%',  left: '68%',   anim: 'blob2', dur: '20s', opacity: 0.30 },
        { color: '#06b6d4', size: 350, top: '30%',  left: '38%',   anim: 'blob3', dur: '24s', opacity: 0.22 },
        { color: '#1e3a8a', size: 300, top: '68%',  left: '2%',    anim: 'blob4', dur: '18s', opacity: 0.28 },
        { color: '#10b981', size: 260, top: '8%',   left: '72%',   anim: 'blob5', dur: '22s', opacity: 0.25 },
      ]
    : [
        { color: '#059669', size: 500, top: '-15%', left: '-8%',   anim: 'blob1', dur: '18s', opacity: 0.35 },
        { color: '#1e3a8a', size: 420, top: '58%',  left: '65%',   anim: 'blob2', dur: '22s', opacity: 0.30 },
        { color: '#34d399', size: 360, top: '22%',  left: '48%',   anim: 'blob3', dur: '26s', opacity: 0.25 },
        { color: '#6366f1', size: 300, top: '72%',  left: '8%',    anim: 'blob4', dur: '20s', opacity: 0.28 },
        { color: '#0ea5e9', size: 250, top: '5%',   left: '78%',   anim: 'blob5', dur: '16s', opacity: 0.25 },
      ];

  return (
    <>
      <style>{`
        @keyframes blob1 {
          0%,100% { transform: translate(0px, 0px) scale(1); }
          33%      { transform: translate(50px, -40px) scale(1.1); }
          66%      { transform: translate(-30px, 25px) scale(0.93); }
        }
        @keyframes blob2 {
          0%,100% { transform: translate(0px, 0px) scale(1); }
          33%      { transform: translate(-60px, 35px) scale(1.12); }
          66%      { transform: translate(40px, -50px) scale(0.9); }
        }
        @keyframes blob3 {
          0%,100% { transform: translate(0px, 0px) scale(1); }
          33%      { transform: translate(40px, 60px) scale(0.94); }
          66%      { transform: translate(-50px, -25px) scale(1.08); }
        }
        @keyframes blob4 {
          0%,100% { transform: translate(0px, 0px) scale(1); }
          50%      { transform: translate(70px, -60px) scale(1.15); }
        }
        @keyframes blob5 {
          0%,100% { transform: translate(0px, 0px) scale(1); }
          40%      { transform: translate(-40px, 50px) scale(0.88); }
          80%      { transform: translate(25px, -25px) scale(1.06); }
        }
      `}</style>

      {blobs.map((blob, i) => (
        <div
          key={i}
          style={{
            position: 'fixed',
            top: blob.top,
            left: blob.left,
            width:  `${blob.size}px`,
            height: `${blob.size}px`,
            borderRadius: '50%',
            background: blob.color,
            opacity: blob.opacity,
            filter: 'blur(90px)',
            animation: `${blob.anim} ${blob.dur} ease-in-out infinite`,
            pointerEvents: 'none',
            zIndex: 0,
            mixBlendMode: 'multiply',
          }}
        />
      ))}
    </>
  );
};

export default AnimatedBlobs;
