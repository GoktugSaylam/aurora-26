import React, { useEffect, useRef } from 'react';

const CHARSET = ' .:+*#@';

function createStar(far = false) {
  return {
    x: 0.9 * (2 * Math.random() - 1),
    y: 0.9 * (2 * Math.random() - 1),
    z: far ? 1.2 + 1.8 * Math.random() : 0.2 + 2.8 * Math.random(),
  };
}

/**
 * Full-screen 60 FPS 3D ASCII Starfield background matching the user's video:
 * 100 stars, slow hypnotic drift ("Towards me"), Standard charset (" .:+*#@")
 */
export default function AsciiStarfield({
  starCount = 100,
  speed = 0.35,
  fov = 85,
  cellW = 9,
  cellH = 16,
}) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    let cols = 150;
    let rows = 50;
    let dpr = window.devicePixelRatio || 1;

    const stars = Array.from({ length: starCount }, () => createStar(false));

    function handleResize() {
      dpr = window.devicePixelRatio || 1;
      const w = window.innerWidth;
      const h = window.innerHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      cols = Math.max(40, Math.floor(w / cellW));
      rows = Math.max(20, Math.floor(h / cellH));
    }

    handleResize();
    window.addEventListener('resize', handleResize);

    let lastTs = performance.now();
    let rafId;

    function render(ts) {
      const dt = Math.min(0.05, (ts - lastTs) / 1000);
      lastTs = ts;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, canvas.width / dpr, canvas.height / dpr);
      ctx.font = `${cellH - 2}px "JetBrains Mono", Consolas, monospace`;
      ctx.textBaseline = 'top';

      const halfCols = cols / 2;
      const halfRows = rows / 2;
      const aspectFovY = fov * (rows / cols);

      for (let i = 0; i < stars.length; i++) {
        const s = stars[i];
        s.z -= dt * speed;
        if (s.z <= 0.12) {
          stars[i] = createStar(true);
          continue;
        }

        const sx = Math.floor(halfCols + (s.x / s.z) * fov);
        const sy = Math.floor(halfRows + (s.y / s.z) * aspectFovY);

        if (sx < 0 || sx >= cols || sy < 0 || sy >= rows) continue;

        const t = Math.max(0, Math.min(1, (3 - s.z) / 2.8));
        const charIdx = Math.min(CHARSET.length - 1, Math.floor(t * CHARSET.length));
        const ch = CHARSET[charIdx];

        if (ch !== ' ') {
          const alpha = 0.25 + t * 0.6;
          ctx.fillStyle = `rgba(210, 225, 255, ${alpha.toFixed(2)})`;
          ctx.fillText(ch, sx * cellW, sy * cellH);
        }
      }

      rafId = requestAnimationFrame(render);
    }

    rafId = requestAnimationFrame(render);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', handleResize);
    };
  }, [starCount, speed, fov, cellW, cellH]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="fixed inset-0 z-0 pointer-events-none select-none"
    />
  );
}
