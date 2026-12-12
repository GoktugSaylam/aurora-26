import React, { useEffect, useMemo, useRef } from 'react';

const CHARS = ' .:+#';
const lerp = (a, b, t) => a + (b - a) * t;

function superR(angle, m, n1, n2, n3) {
  const a = (m * angle) / 4;
  const t1 = Math.pow(Math.abs(Math.cos(a)), n2);
  const t2 = Math.pow(Math.abs(Math.sin(a)), n3);
  const sum = t1 + t2;
  return sum === 0 ? 0 : Math.pow(sum, -1 / n1);
}

function posAt(theta, phi, m, n1, n2, n3) {
  const r1 = superR(theta, m, n1, n2, n3);
  const r2 = superR(phi, m, n1, n2, n3);
  const cosPhi = Math.cos(phi);
  return [
    r1 * Math.cos(theta) * r2 * cosPhi,
    r1 * Math.sin(theta) * r2 * cosPhi,
    r2 * Math.sin(phi),
  ];
}

/**
 * Live 60 FPS 3D ASCII Spiky Ball (Supershape) matching user's screenshot:
 * Shape: Spiky Ball, Symmetry: 8, n1=0.3, n2=0.5, n3=1.0, Auto XYZ rotation,
 * Render: Neon + Solar directional lighting, Characters: " .:+#", Scale: 120%, Contrast: 2.5
 */
export default function AsciiSpikyStar({
  cols = 34,
  rows = 20,
  symmetry = 8,
  n1 = 0.3,
  n2 = 0.5,
  n3 = 1.0,
  cellW = 8,
  cellH = 14,
}) {
  const canvasRef = useRef(null);

  const samples = useMemo(() => {
    const uSteps = 96;
    const vSteps = 50;
    const eps = 0.012;
    const pts = [];

    for (let i = 0; i <= uSteps; i++) {
      const theta = -Math.PI + (2 * Math.PI * i) / uSteps;
      for (let j = 0; j <= vSteps; j++) {
        const phi = -Math.PI / 2 + (Math.PI * j) / vSteps;
        const p = posAt(theta, phi, symmetry, n1, n2, n3);
        const pu = posAt(theta + eps, phi, symmetry, n1, n2, n3);
        const pv = posAt(theta, phi + eps, symmetry, n1, n2, n3);

        const ux = pu[0] - p[0];
        const uy = pu[1] - p[1];
        const uz = pu[2] - p[2];
        const vx = pv[0] - p[0];
        const vy = pv[1] - p[1];
        const vz = pv[2] - p[2];

        let nx = uy * vz - uz * vy;
        let ny = uz * vx - ux * vz;
        let nz = ux * vy - uy * vx;
        const len = Math.hypot(nx, ny, nz) || 1;
        nx /= len;
        ny /= len;
        nz /= len;

        if (nx * p[0] + ny * p[1] + nz * p[2] < 0) {
          nx = -nx;
          ny = -ny;
          nz = -nz;
        }

        pts.push({ px: p[0], py: p[1], pz: p[2], nx, ny, nz });
      }
    }
    return pts;
  }, [symmetry, n1, n2, n3]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const dpr = window.devicePixelRatio || 1;

    canvas.width = cols * cellW * dpr;
    canvas.height = rows * cellH * dpr;
    canvas.style.width = `${cols * cellW}px`;
    canvas.style.height = `${rows * cellH}px`;

    const zBuf = new Float32Array(cols * rows);
    const keyBuf = new Float32Array(cols * rows);
    const fillBuf = new Float32Array(cols * rows);

    // Solar key light (right/lower-front) + cool cyan rim/fill light (left/upper)
    const kx = 0.62, ky = -0.25, kz = 0.74;
    const fx = -0.65, fy = 0.42, fz = 0.63;

    const scaleX = cols * 0.43;
    const scaleY = rows * 0.43;
    const cx = cols / 2;
    const cy = rows / 2;

    let rafId;

    function render(ts) {
      const t = ts * 0.001;
      // Auto XYZ 3-axis rotation
      const ax = t * 0.65;
      const ay = t * 0.85;
      const az = t * 0.55;

      const cosX = Math.cos(ax), sinX = Math.sin(ax);
      const cosY = Math.cos(ay), sinY = Math.sin(ay);
      const cosZ = Math.cos(az), sinZ = Math.sin(az);

      zBuf.fill(-1e9);
      keyBuf.fill(-1);

      for (let i = 0; i < samples.length; i++) {
        const s = samples[i];

        // Rotate Z -> X -> Y
        const x1 = s.px * cosZ - s.py * sinZ;
        const y1 = s.px * sinZ + s.py * cosZ;
        const z1 = s.pz;

        const nx1 = s.nx * cosZ - s.ny * sinZ;
        const ny1 = s.nx * sinZ + s.ny * cosZ;
        const nz1 = s.nz;

        const y2 = y1 * cosX - z1 * sinX;
        const z2 = y1 * sinX + z1 * cosX;
        const ny2 = ny1 * cosX - nz1 * sinX;
        const nz2 = ny1 * sinX + nz1 * cosX;

        const x3 = x1 * cosY + z2 * sinY;
        const z3 = -x1 * sinY + z2 * cosY;
        const nx3 = nx1 * cosY + nz2 * sinY;
        const nz3 = -nx1 * sinY + nz2 * cosY;

        const sx = Math.round(cx + x3 * scaleX);
        const sy = Math.round(cy - y2 * scaleY);

        if (sx >= 0 && sx < cols && sy >= 0 && sy < rows) {
          const idx = sy * cols + sx;
          if (z3 > zBuf[idx]) {
            zBuf[idx] = z3;
            const keyDot = Math.max(0, nx3 * kx + ny2 * ky + nz3 * kz);
            const fillDot = Math.max(0, nx3 * fx + ny2 * fy + nz3 * fz);
            keyBuf[idx] = keyDot;
            fillBuf[idx] = fillDot;
          }
        }
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, cols * cellW, rows * cellH);
      ctx.font = `bold ${cellH - 1}px "JetBrains Mono", Consolas, monospace`;
      ctx.textBaseline = 'top';

      for (let y = 0; y < rows; y++) {
        const rowOff = y * cols;
        for (let x = 0; x < cols; x++) {
          const idx = rowOff + x;
          const kVal = keyBuf[idx];
          if (kVal < 0) continue;

          const fVal = fillBuf[idx];
          // Contrast 2.5 boost
          const totalLum = Math.min(1, Math.pow(kVal * 0.85 + fVal * 0.55 + 0.08, 0.7) * 1.45);
          const cIdx = Math.min(
            CHARS.length - 1,
            Math.max(1, Math.floor(totalLum * CHARS.length))
          );
          const ch = CHARS[cIdx];

          // Blend Neon Cyan (#4ad8ff) <-> Warm Solar Gold (#ffae42) <-> White highlight
          const mix = kVal / (kVal + fVal + 0.001);
          let r = Math.round(lerp(74, 255, mix));
          let g = Math.round(lerp(216, 178, mix));
          let b = Math.round(lerp(255, 66, mix));

          if (totalLum > 0.82) {
            const hi = (totalLum - 0.82) / 0.18;
            r = Math.round(lerp(r, 255, hi));
            g = Math.round(lerp(g, 250, hi));
            b = Math.round(lerp(b, 240, hi));
          }

          ctx.fillStyle = `rgb(${r}, ${g}, ${b})`;
          ctx.fillText(ch, x * cellW, y * cellH);
        }
      }

      rafId = requestAnimationFrame(render);
    }

    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, [cols, rows, cellW, cellH, samples]);

  return <canvas ref={canvasRef} className="pointer-events-none select-none" />;
}
