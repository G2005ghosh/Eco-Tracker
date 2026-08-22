import React, { useEffect, useRef } from 'react';

const ParticleBlobs = ({ color = '#1e3a8a', count = 40, contained = false }) => {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    const resize = () => {
      if (contained && canvas.parentElement) {
        canvas.width = canvas.parentElement.clientWidth;
        canvas.height = canvas.parentElement.clientHeight;
      } else {
        canvas.width  = window.innerWidth;
        canvas.height = window.innerHeight;
      }
    };
    resize();
    window.addEventListener('resize', resize);

    // Parse the hex color into rgb
    const hexToRgb = (hex) => {
      const r = parseInt(hex.slice(1,3), 16);
      const g = parseInt(hex.slice(3,5), 16);
      const b = parseInt(hex.slice(5,7), 16);
      return { r, g, b };
    };

    // Create particle list
    const colors = [color, '#059669', '#06b6d4', '#6366f1', '#f59e0b'];
    const particles = Array.from({ length: count }, () => {
      const c = colors[Math.floor(Math.random() * colors.length)];
      const { r, g, b } = hexToRgb(c);
      return {
        x:       Math.random() * canvas.width,
        y:       Math.random() * canvas.height,
        r:       Math.random() * 5 + 3,         // radius 3-8px
        speedX:  (Math.random() - 0.5) * 0.7,
        speedY:  (Math.random() - 0.5) * 0.7,
        opacity: Math.random() * 0.5 + 0.3,     // 0.3 - 0.8
        pulseSpeed: Math.random() * 0.02 + 0.005,
        pulseOffset: Math.random() * Math.PI * 2,
        r_color: r, g_color: g, b_color: b,
      };
    });

    let animId;
    let frame = 0;

    const draw = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      frame++;

      particles.forEach(p => {
        // Move
        p.x += p.speedX;
        p.y += p.speedY;

        // Bounce off edges
        if (p.x < 0 || p.x > canvas.width)  p.speedX *= -1;
        if (p.y < 0 || p.y > canvas.height) p.speedY *= -1;

        // Pulsing opacity
        const pulse = Math.sin(frame * p.pulseSpeed + p.pulseOffset);
        const currentOpacity = p.opacity + pulse * 0.15;

        // Draw glowing blob
        const gradient = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 2.5);
        gradient.addColorStop(0,   `rgba(${p.r_color},${p.g_color},${p.b_color},${currentOpacity})`);
        gradient.addColorStop(0.5, `rgba(${p.r_color},${p.g_color},${p.b_color},${currentOpacity * 0.5})`);
        gradient.addColorStop(1,   `rgba(${p.r_color},${p.g_color},${p.b_color},0)`);

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r * 2.5, 0, Math.PI * 2);
        ctx.fillStyle = gradient;
        ctx.fill();

        // Solid inner dot
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r * 0.5, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${p.r_color},${p.g_color},${p.b_color},${currentOpacity * 0.9})`;
        ctx.fill();
      });

      animId = requestAnimationFrame(draw);
    };

    draw();

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', resize);
    };
  }, [color, count]);

  return (
    <canvas
      ref={canvasRef}
      style={{
        position: contained ? 'absolute' : 'fixed',
        inset: 0,
        zIndex: 0,
        pointerEvents: 'none',
        borderRadius: contained ? 'inherit' : 0,
      }}
    />
  );
};

export default ParticleBlobs;
