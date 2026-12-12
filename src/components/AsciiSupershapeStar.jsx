import React, { useEffect, useMemo, useRef } from 'react';

const CHARS = ' .:+#';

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
 * Live 3D Rotating ASCII Supershape Star matching asciiart.eu/tools/3d-to-ascii-art screenshot:
 * Shape: Star, Symmetry: 6, n1=0.4, n2=0.4, n3=0.4, Auto Z rotation, Directional light, Characters: " .:+#"
 */
export default function AsciiSupershapeStar({
  cols = 20,
  rows = 12,
  symmetry = 6,
  n1 = 0.4,
  n2 = 0.4,
  n3 = 0.4,
  speed = 1.0,
  tiltX = -0.65,
  tiltY = 0.35,
  phaseOffset = 0,
}) {
  const preRef = useRef(null);

  const samples = useMemo(() => {
    const uSteps = 84;
    const vSteps = 44;
    const eps = 0.015;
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

        // Ensure normal points outward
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
    let rafId;
    let lastFrame = 0;
    const zBuf = new Float32Array(cols * rows);
    const lBuf = new Float32Array(cols * rows);

    // Directional light matching the screenshot's upper-left/front light dial
    const lx = -0.35;
    const ly = 0.45;
    const lz = 0.82;

    const cosX = Math.cos(tiltX);
    const sinX = Math.sin(tiltX);
    const cosY = Math.cos(tiltY);
    const sinY = Math.sin(tiltY);

    const scaleX = cols * 0.42;
    const scaleY = rows * 0.42;
    const cx = cols / 2;
    const cy = rows / 2;

    function frame(ts) {
      rafId = requestAnimationFrame(frame);
      if (ts - lastFrame < 33) return;
      lastFrame = ts;

      const az = ts * 0.001 * speed + phaseOffset;
      const cosZ = Math.cos(az);
      const sinZ = Math.sin(az);

      zBuf.fill(-1e9);
      lBuf.fill(-1);

      for (let i = 0; i < samples.length; i++) {
        const s = samples[i];

        // 1. Auto-rotate around Z
        const x1 = s.px * cosZ - s.py * sinZ;
        const y1 = s.px * sinZ + s.py * cosZ;
        const z1 = s.pz;

        const nx1 = s.nx * cosZ - s.ny * sinZ;
        const ny1 = s.nx * sinZ + s.ny * cosZ;
        const nz1 = s.nz;

        // 2. Fixed X tilt
        const y2 = y1 * cosX - z1 * sinX;
        const z2 = y1 * sinX + z1 * cosX;
        const ny2 = ny1 * cosX - nz1 * sinX;
        const nz2 = ny1 * sinX + nz1 * cosX;

        // 3. Fixed Y tilt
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
            const dot = Math.max(0, nx3 * lx + ny2 * ly + nz3 * lz);
            // Contrast 1.8 boost matching screenshot
            lBuf[idx] = Math.min(1, Math.pow(dot, 0.75) * 1.45 + 0.08);
          }
        }
      }

      let out = '';
      for (let y = 0; y < rows; y++) {
        const rowOff = y * cols;
        for (let x = 0; x < cols; x++) {
          const lum = lBuf[rowOff + x];
          if (lum < 0) {
            out += ' ';
          } else {
            const cIdx = Math.min(
              CHARS.length - 1,
              Math.max(1, Math.floor(lum * CHARS.length))
            );
            out += CHARS[cIdx];
          }
        }
        if (y < rows - 1) out += '\n';
      }

      if (preRef.current) {
        preRef.current.textContent = out;
      }
    }

    rafId = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(rafId);
  }, [cols, rows, speed, tiltX, tiltY, phaseOffset, samples]);

  return (
    <pre
      ref={preRef}
      className="ascii-art text-xs sm:text-sm text-slate-100 leading-[1.05] pointer-events-none select-none"
    />
  );
}
