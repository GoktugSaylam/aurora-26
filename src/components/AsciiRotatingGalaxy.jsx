import React, { useEffect, useRef } from 'react';

const GRADIENTS = {
  classic: ' .:-=+*#%@',
  smooth: " .'`^,:;!+*coO0@#",
  starry: ' .:;!',
  block: '░▒▓█',
};

const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
const lerp = (a, b, t) => a + (b - a) * t;
const randn = () => Math.random() + Math.random() + Math.random() + Math.random() - 2;

function paletteColor(palette, d, depth) {
  switch (palette) {
    case 'ice':
      return `hsl(${lerp(205, 190, d)} 50% ${lerp(96, 78, depth)}%)`;
    case 'gold':
      return `hsl(${lerp(35, 15, d)} 85% ${lerp(88, 70, depth)}%)`;
    case 'magenta':
      return `hsl(${lerp(305, 260, d)} 85% ${lerp(90, 72, depth)}%)`;
    case 'blue':
      return `hsl(${lerp(210, 180, d)} 80% ${lerp(85, 65, depth)}%)`;
    default:
      return '#dfe7ff';
  }
}

/**
 * 60 FPS Canvas-rendered ASCII Rotating Galaxy matching asciiart.eu/animations/ascii-rotating-galaxy
 * Default props match screenshot: Ice / blue-white, Classic, Arms 3, Stars 1600, Speed 19°/s, Size 63, Twist 0.43, Noise 0.06, Glow 1.0, Twinkle 1.0
 */
export default function AsciiRotatingGalaxy({
  cols = 46,
  rows = 24,
  radius = 16,
  palette = 'ice',
  gradient = 'classic',
  arms = 3,
  count = 1600,
  speedDeg = 19,
  twist = 0.43,
  noise = 0.06,
  glow = 1.0,
  twinkle = 1.0,
  cellW = 8,
  cellH = 14,
}) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const dpr = window.devicePixelRatio || 1;

    canvas.width = cols * cellW * dpr;
    canvas.height = rows * cellH * dpr;
    canvas.style.width = `${cols * cellW}px`;
    canvas.style.height = `${rows * cellH}px`;

    const stars = [];
    for (let i = 0; i < count; i++) {
      const u = Math.random();
      const r = radius * Math.sqrt(u);
      const theta =
        (Math.floor(Math.random() * arms) / arms) * Math.PI * 2 +
        r * twist +
        randn() * noise;
      stars.push({
        r,
        theta,
        depth: Math.random(),
        phase: Math.random() * Math.PI * 2,
      });
    }

    const chars = GRADIENTS[gradient] || GRADIENTS.classic;
    const speedRad = (speedDeg * Math.PI) / 180;
    const cx = (cols / 2) | 0;
    const cy = (rows / 2) | 0;

    const charBuf = new Array(cols * rows);
    const colorBuf = new Array(cols * rows);

    let angle = 0;
    let lastTs = performance.now();
    let rafId = null;
    let isVisible = true;

    function coreGlow(x, y) {
      const dx = x - cx;
      const dy = y - cy;
      const rNorm = Math.sqrt(dx * dx + dy * dy) / (0.9 * radius || 1);
      return Math.exp(-4 * rNorm * rNorm) * glow;
    }

    function render(ts) {
      if (!isVisible) {
        rafId = null;
        return;
      }
      const dt = Math.min(0.1, (ts - lastTs) / 1000);
      lastTs = ts;
      angle += speedRad * dt;

      charBuf.fill(' ');
      colorBuf.fill('');

      for (let i = 0; i < stars.length; i++) {
        const s = stars[i];
        const a = s.theta + angle;
        const rx = Math.cos(a) * s.r;
        const ry = Math.sin(a) * s.r * 0.55;
        const ox = (cx + Math.round(rx)) | 0;
        const oy = (cy + Math.round(ry)) | 0;
        if (ox < 0 || ox >= cols || oy < 0 || oy >= rows) continue;

        const dist = Math.sqrt(rx * rx + ry * ry);
        const d = clamp(dist / (radius || 1), 0, 1);
        let p = (1 - d * d) * (0.6 + 0.4 * (1 - s.depth));
        if (twinkle > 0) {
          p *= 0.7 + 0.3 * Math.sin(s.phase + 0.0025 * ts * (1 + 3 * s.depth));
          p = lerp(p, 1, 0.05 * twinkle * (1 - d));
        }

        const val = clamp(p + coreGlow(ox, oy), 0, 1);
        const charIdx = clamp(Math.round(val * (chars.length - 1)), 0, chars.length - 1);
        const idx = oy * cols + ox;
        charBuf[idx] = chars[charIdx];
        colorBuf[idx] = paletteColor(palette, d, s.depth);
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, cols * cellW, rows * cellH);
      ctx.font = `bold ${cellH - 1}px "JetBrains Mono", Consolas, monospace`;
      ctx.textBaseline = 'top';

      for (let y = 0; y < rows; y++) {
        const rowOff = y * cols;
        for (let x = 0; x < cols; x++) {
          const ch = charBuf[rowOff + x];
          if (ch !== ' ') {
            ctx.fillStyle = colorBuf[rowOff + x];
            ctx.fillText(ch, x * cellW, y * cellH);
          }
        }
      }

      rafId = requestAnimationFrame(render);
    }

    const observer = new IntersectionObserver(
      (entries) => {
        isVisible = entries[0].isIntersecting;
        if (isVisible && rafId === null) {
          lastTs = performance.now();
          rafId = requestAnimationFrame(render);
        }
      },
      { rootMargin: '250px' }
    );
    observer.observe(canvas);

    rafId = requestAnimationFrame(render);
    return () => {
      observer.disconnect();
      if (rafId !== null) cancelAnimationFrame(rafId);
    };
  }, [cols, rows, radius, palette, gradient, arms, count, speedDeg, twist, noise, glow, twinkle, cellW, cellH]);

  return <canvas ref={canvasRef} className="pointer-events-none select-none" />;
}
