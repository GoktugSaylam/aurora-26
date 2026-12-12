import React, { useEffect, useMemo, useRef } from 'react';

const CHARS = ' .:-=+*#%@';
const SHORT_CHARS = ' .:+#';
const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
const lerp = (a, b, t) => a + (b - a) * t;

function superR(angle, m, n1, n2, n3) {
  const a = (m * angle) / 4;
  const t1 = Math.pow(Math.abs(Math.cos(a)), n2);
  const t2 = Math.pow(Math.abs(Math.sin(a)), n3);
  const sum = t1 + t2;
  return sum === 0 ? 0 : Math.pow(sum, -1 / n1);
}

function buildSurfaceGrid(uSteps, vSteps, uMin, uMax, vMin, vMax, evalPos, tag = 0) {
  const pts = [];
  const eps = 0.012;
  for (let i = 0; i <= uSteps; i++) {
    const u = uMin + ((uMax - uMin) * i) / uSteps;
    for (let j = 0; j <= vSteps; j++) {
      const v = vMin + ((vMax - vMin) * j) / vSteps;
      const p = evalPos(u, v);
      const pu = evalPos(u + eps, v);
      const pv = evalPos(u, v + eps);

      const ux = pu[0] - p[0], uy = pu[1] - p[1], uz = pu[2] - p[2];
      const vx = pv[0] - p[0], vy = pv[1] - p[1], vz = pv[2] - p[2];

      let nx = uy * vz - uz * vy;
      let ny = uz * vx - ux * vz;
      let nz = ux * vy - uy * vx;
      const len = Math.hypot(nx, ny, nz) || 1;
      nx /= len; ny /= len; nz /= len;

      if (nx * p[0] + ny * p[1] + nz * p[2] < 0) {
        nx = -nx; ny = -ny; nz = -nz;
      }
      pts.push({ px: p[0], py: p[1], pz: p[2], nx, ny, nz, tag: typeof tag === 'function' ? tag(u, v, p) : tag });
    }
  }
  return pts;
}

function generatePresetSamples(preset) {
  switch (preset) {
    case 'star6': {
      return buildSurfaceGrid(72, 38, -Math.PI, Math.PI, -Math.PI / 2, Math.PI / 2, (th, ph) => {
        const r1 = superR(th, 6, 0.4, 0.4, 0.4);
        const r2 = superR(ph, 6, 0.4, 0.4, 0.4);
        return [r1 * Math.cos(th) * r2 * Math.cos(ph), r1 * Math.sin(th) * r2 * Math.cos(ph), r2 * Math.sin(ph)];
      });
    }

    case 'noelStar4': {
      return buildSurfaceGrid(72, 38, -Math.PI, Math.PI, -Math.PI / 2, Math.PI / 2, (th, ph) => {
        const r1 = superR(th, 4, 0.34, 0.42, 0.42);
        const r2 = superR(ph, 4, 0.34, 0.42, 0.42);
        return [r1 * Math.cos(th) * r2 * Math.cos(ph), r1 * Math.sin(th) * r2 * Math.cos(ph), r2 * Math.sin(ph)];
      });
    }

    case 'spiky8': {
      return buildSurfaceGrid(80, 42, -Math.PI, Math.PI, -Math.PI / 2, Math.PI / 2, (th, ph) => {
        const r1 = superR(th, 8, 0.3, 0.5, 1.0);
        const r2 = superR(ph, 8, 0.3, 0.5, 1.0);
        return [r1 * Math.cos(th) * r2 * Math.cos(ph), r1 * Math.sin(th) * r2 * Math.cos(ph), r2 * Math.sin(ph)];
      });
    }

    case 'saturn':
    case 'icePlanet': {
      const sphereR = preset === 'saturn' ? 0.5 : 0.54;
      const rInner = preset === 'saturn' ? 0.68 : 0.76;
      const rOuter = preset === 'saturn' ? 1.05 : 1.0;
      const pts = buildSurfaceGrid(56, 30, -Math.PI, Math.PI, -Math.PI / 2, Math.PI / 2, (th, ph) => [
        sphereR * Math.cos(ph) * Math.cos(th),
        sphereR * Math.cos(ph) * Math.sin(th),
        sphereR * Math.sin(ph),
      ], 0);

      // Add 3D ring points (both top and bottom faces so lighting works at any tilt)
      const aSteps = 96;
      const rSteps = 10;
      for (let i = 0; i < aSteps; i++) {
        const a = (2 * Math.PI * i) / aSteps;
        const ca = Math.cos(a), sa = Math.sin(a);
        for (let j = 0; j <= rSteps; j++) {
          const rr = lerp(rInner, rOuter, j / rSteps);
          pts.push({ px: rr * ca, py: rr * sa, pz: 0.01, nx: ca * 0.25, ny: sa * 0.25, nz: 0.97, tag: 1 });
          pts.push({ px: rr * ca, py: rr * sa, pz: -0.01, nx: ca * 0.25, ny: sa * 0.25, nz: -0.97, tag: 1 });
        }
      }
      return pts;
    }

    case 'moon':
    case 'crescentMoon': {
      const craters = [
        [0.55, 0.4, 0.5, 0.34],
        [-0.6, 0.3, 0.45, 0.28],
        [0.1, -0.75, 0.35, 0.32],
        [-0.35, -0.4, -0.65, 0.3],
        [0.65, -0.25, -0.45, 0.26],
      ];
      return buildSurfaceGrid(64, 34, -Math.PI, Math.PI, -Math.PI / 2, Math.PI / 2, (th, ph) => {
        const x = Math.cos(ph) * Math.cos(th);
        const y = Math.cos(ph) * Math.sin(th);
        const z = Math.sin(ph);
        let r = 0.88 + 0.03 * Math.sin(5 * th) * Math.cos(4 * ph);
        for (const [cx, cy, cz, cr] of craters) {
          const l = Math.hypot(cx, cy, cz);
          const d = Math.hypot(x - cx / l, y - cy / l, z - cz / l);
          if (d < cr) {
            const q = d / cr;
            r -= 0.11 * (1 - q * q);
          } else if (d < cr * 1.22) {
            r += 0.03;
          }
        }
        return [r * x, r * y, r * z];
      });
    }

    case 'asteroid': {
      return buildSurfaceGrid(60, 32, -Math.PI, Math.PI, -Math.PI / 2, Math.PI / 2, (th, ph) => {
        const x = Math.cos(ph) * Math.cos(th);
        const y = Math.cos(ph) * Math.sin(th);
        const z = Math.sin(ph);
        const r =
          0.76 +
          0.14 * Math.sin(3 * th) * Math.cos(2 * ph) +
          0.1 * Math.cos(2 * th - 3 * ph) +
          0.06 * Math.sin(5 * ph);
        return [r * x * 1.05, r * y * 0.85, r * z * 0.78];
      });
    }

    case 'ufo': {
      // Disc body
      const pts = buildSurfaceGrid(68, 26, -Math.PI, Math.PI, -Math.PI / 2, Math.PI / 2, (th, ph) => [
        0.98 * Math.cos(ph) * Math.cos(th),
        0.98 * Math.cos(ph) * Math.sin(th),
        0.22 * Math.sin(ph),
      ], 0);
      // Upper cockpit dome
      const dome = buildSurfaceGrid(48, 18, -Math.PI, Math.PI, 0, Math.PI / 2, (th, ph) => [
        0.46 * Math.cos(ph) * Math.cos(th),
        0.46 * Math.cos(ph) * Math.sin(th),
        0.16 + 0.34 * Math.sin(ph),
      ], 1);
      return pts.concat(dome);
    }

    case 'satellite': {
      const pts = [];
      // Central cylindrical body
      const body = buildSurfaceGrid(36, 16, -Math.PI, Math.PI, -0.26, 0.26, (th, z) => [
        0.22 * Math.cos(th),
        0.22 * Math.sin(th),
        z,
      ], 0);
      pts.push(...body);

      // Left & Right Solar Panel Wings + struts
      for (const side of [-1, 1]) {
        for (let ix = 0; ix <= 22; ix++) {
          const x = side * lerp(0.34, 1.04, ix / 22);
          for (let iz = 0; iz <= 12; iz++) {
            const z = lerp(-0.24, 0.24, iz / 12);
            pts.push({ px: x, py: 0.02, pz: z, nx: 0, ny: 1, nz: 0, tag: 1 });
            pts.push({ px: x, py: -0.02, pz: z, nx: 0, ny: -1, nz: 0, tag: 1 });
          }
        }
        // Connecting strut
        for (let s = 0; s <= 8; s++) {
          const x = side * lerp(0.2, 0.34, s / 8);
          pts.push({ px: x, py: 0, pz: 0, nx: 0, ny: 0, nz: 1, tag: 0 });
        }
      }

      // Communications Dish at front (+Z)
      const dish = buildSurfaceGrid(28, 10, -Math.PI, Math.PI, 0, 0.28, (th, r) => [
        r * Math.cos(th),
        r * Math.sin(th),
        0.3 + r * r * 0.6,
      ], 2);
      pts.push(...dish);
      return pts;
    }

    case 'probe': {
      // Crystal Octahedron Probe + Antenna Spikes
      const pts = buildSurfaceGrid(56, 30, -Math.PI, Math.PI, -Math.PI / 2, Math.PI / 2, (th, ph) => {
        const r1 = superR(th, 4, 0.72, 0.72, 0.72);
        const r2 = superR(ph, 4, 0.72, 0.72, 0.72);
        return [0.78 * r1 * Math.cos(th) * r2 * Math.cos(ph), 0.78 * r1 * Math.sin(th) * r2 * Math.cos(ph), 0.92 * r2 * Math.sin(ph)];
      }, 0);
      for (let k = -20; k <= 20; k++) {
        const z = (k / 20) * 1.08;
        pts.push({ px: 0, py: 0, pz: z, nx: 0.7, ny: 0.7, nz: 0, tag: 1 });
      }
      return pts;
    }

    case 'station': {
      // 3D Orbital Space Station (AURORA-26): pressurized habitat cylinders, central node, main truss, 4 solar wings & docking collar
      const pts = [];

      // 1. Main Habitat Cylinder (along Y)
      pts.push(
        ...buildSurfaceGrid(32, 22, -Math.PI, Math.PI, -0.46, 0.46, (th, y) => [
          0.14 * Math.cos(th),
          y,
          0.14 * Math.sin(th),
        ], 0)
      );

      // 2. Cross Research / Airlock Module (along Z)
      pts.push(
        ...buildSurfaceGrid(28, 18, -Math.PI, Math.PI, -0.36, 0.36, (th, z) => [
          0.11 * Math.cos(th),
          0.11 * Math.sin(th),
          z,
        ], 0)
      );

      // 3. Central Pressurized Node Sphere + Docking Ring
      pts.push(
        ...buildSurfaceGrid(28, 16, -Math.PI, Math.PI, -Math.PI / 2, Math.PI / 2, (th, ph) => [
          0.19 * Math.cos(ph) * Math.cos(th),
          0.19 * Math.cos(ph) * Math.sin(th),
          0.19 * Math.sin(ph),
        ], 2)
      );

      // 4. Long Main Truss Spine (along X: -1.16 .. +1.16)
      pts.push(
        ...buildSurfaceGrid(16, 44, -Math.PI, Math.PI, -1.16, 1.16, (th, x) => [
          x,
          0.045 * Math.cos(th),
          0.045 * Math.sin(th),
        ], 0)
      );

      // 5. Four Large Dual-Lobe 3D Solar Panel Arrays (2 Left, 2 Right), tilted slightly to catch light
      const wingCenters = [-0.96, -0.58, 0.58, 0.96];
      const panelTilt = 0.32;
      const cp = Math.cos(panelTilt);
      const sp = Math.sin(panelTilt);

      for (const wx of wingCenters) {
        for (const lobe of [-1, 1]) {
          for (let ix = 0; ix <= 11; ix++) {
            const lx = wx + lerp(-0.13, 0.13, ix / 11);
            for (let iy = 0; iy <= 20; iy++) {
              const rawY = lobe * lerp(0.11, 0.74, iy / 20);
              const py = rawY * cp;
              const pz = rawY * sp;
              pts.push({ px: lx, py, pz: pz + 0.012, nx: 0, ny: -sp, nz: cp, tag: 1 });
              pts.push({ px: lx, py, pz: pz - 0.012, nx: 0, ny: sp, nz: -cp, tag: 1 });
            }
          }
        }
      }

      return pts;
    }

    case 'earth': {
      // 3D Rotating Earth Globe with procedural continents (tag 1), oceans (tag 0), and polar ice caps (tag 2)
      return buildSurfaceGrid(
        110,
        56,
        -Math.PI,
        Math.PI,
        -Math.PI / 2,
        Math.PI / 2,
        (th, ph) => [
          0.95 * Math.cos(ph) * Math.cos(th),
          0.95 * Math.cos(ph) * Math.sin(th),
          0.95 * Math.sin(ph),
        ],
        (th, ph) => {
          if (Math.abs(ph) > 1.18 + 0.06 * Math.sin(3 * th)) return 2; // Polar snow cap
          const n =
            Math.sin(1.7 * th + 0.5) * Math.cos(1.9 * ph) +
            0.55 * Math.sin(3.3 * th - 1.2 * ph + 1.1) +
            0.35 * Math.cos(5.1 * th + 2.7 * ph);
          return n > 0.14 ? 1 : 0; // 1 = Continent, 0 = Ocean
        }
      );
    }

    default:
      return [];
  }
}

function getColorForPreset(preset, tag, lum, mix) {
  const b = clamp(lum, 0.18, 1);
  switch (preset) {
    case 'saturn':
      if (tag === 1) return `rgba(${Math.round(235 * b)}, ${Math.round(198 * b)}, ${Math.round(135 * b)}, 0.95)`;
      return `rgb(${Math.round(245 * b)}, ${Math.round(210 * b)}, ${Math.round(150 * b)})`;
    case 'icePlanet':
      if (tag === 1) return `rgba(${Math.round(165 * b)}, ${Math.round(235 * b)}, ${Math.round(255 * b)}, 0.9)`;
      return `rgb(${Math.round(130 * b)}, ${Math.round(215 * b)}, ${Math.round(248 * b)})`;
    case 'ufo':
      if (tag === 1) return `rgb(${Math.round(150 * b)}, ${Math.round(255 * b)}, ${Math.round(220 * b)})`;
      return `rgb(${Math.round(190 * b)}, ${Math.round(215 * b)}, ${Math.round(240 * b)})`;
    case 'satellite':
      if (tag === 1) return `rgb(${Math.round(115 * b)}, ${Math.round(195 * b)}, ${Math.round(255 * b)})`;
      return `rgb(${Math.round(230 * b)}, ${Math.round(235 * b)}, ${Math.round(245 * b)})`;
    case 'spiky8': {
      const r = Math.round(lerp(74, 255, mix) * b);
      const g = Math.round(lerp(216, 178, mix) * b);
      const bl = Math.round(lerp(255, 70, mix) * b);
      return `rgb(${r}, ${g}, ${bl})`;
    }
    case 'noelStar4':
      return `rgb(${Math.round(255 * b)}, ${Math.round(225 * b)}, ${Math.round(140 * b)})`;
    case 'asteroid':
      return `rgb(${Math.round(198 * b)}, ${Math.round(182 * b)}, ${Math.round(168 * b)})`;
    case 'probe':
      return `rgb(${Math.round(195 * b)}, ${Math.round(175 * b)}, ${Math.round(255 * b)})`;
    case 'station':
      if (tag === 1) return `rgb(${Math.round(105 * b)}, ${Math.round(195 * b)}, ${Math.round(255 * b)})`; // Solar arrays
      if (tag === 2) return `rgb(${Math.round(255 * b)}, ${Math.round(220 * b)}, ${Math.round(145 * b)})`; // Central docking core
      return `rgb(${Math.round(230 * b)}, ${Math.round(238 * b)}, ${Math.round(248 * b)})`; // Habitat & truss
    case 'earth':
      if (tag === 2) return `rgb(${Math.round(240 * b)}, ${Math.round(248 * b)}, ${Math.round(255 * b)})`; // Ice cap
      if (tag === 1) return `rgb(${Math.round(110 * b)}, ${Math.round(225 * b)}, ${Math.round(155 * b)})`; // Continent
      return `rgb(${Math.round(75 * b)}, ${Math.round(155 * b)}, ${Math.round(235 * b)})`; // Ocean
    default:
      return `rgb(${Math.round(225 * b)}, ${Math.round(234 * b)}, ${Math.round(248 * b)})`;
  }
}

/**
 * Compact, IntersectionObserver-optimized 3D ASCII Object Renderer.
 * Only animates while near/inside the viewport so dozens of objects scroll at 60 FPS effortlessly.
 */
export default function Ascii3DObject({
  preset = 'star6',
  cols = 24,
  rows = 14,
  cellW = 7,
  cellH = 12,
  rotSpeed = [0, 0, 0.8],
  baseTilt = [-0.55, 0.25, 0],
  shortRamp = false,
  crescentLight = false,
  phase = 0,
}) {
  const canvasRef = useRef(null);
  const samples = useMemo(() => generatePresetSamples(preset), [preset]);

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
    const lBuf = new Float32Array(cols * rows);
    const fBuf = new Float32Array(cols * rows);
    const tBuf = new Int8Array(cols * rows);

    const kx = crescentLight ? 0.92 : 0.52;
    const ky = crescentLight ? 0.18 : 0.42;
    const kz = crescentLight ? 0.34 : 0.74;

    const fx = -0.62, fy = 0.35, fz = 0.68;

    const scaleFactor = preset === 'station' ? 0.37 : 0.43;
    const scaleX = cols * scaleFactor;
    const scaleY = rows * scaleFactor;
    const cx = cols / 2;
    const cy = rows / 2;
    const chars = shortRamp ? SHORT_CHARS : CHARS;

    let isVisible = true;
    let rafId = null;
    let lastRender = 0;

    function drawFrame(ts) {
      if (!isVisible) {
        rafId = null;
        return;
      }
      rafId = requestAnimationFrame(drawFrame);
      if (ts - lastRender < 32) return;
      lastRender = ts;

      const t = ts * 0.001 + phase;
      const ax = baseTilt[0] + t * rotSpeed[0];
      const ay = baseTilt[1] + t * rotSpeed[1];
      const az = baseTilt[2] + t * rotSpeed[2];

      const cosX = Math.cos(ax), sinX = Math.sin(ax);
      const cosY = Math.cos(ay), sinY = Math.sin(ay);
      const cosZ = Math.cos(az), sinZ = Math.sin(az);

      zBuf.fill(-1e9);
      lBuf.fill(-1);

      for (let i = 0; i < samples.length; i++) {
        const s = samples[i];

        // Spin Z -> Tilt X -> Tilt Y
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
            lBuf[idx] = keyDot;
            fBuf[idx] = fillDot;
            tBuf[idx] = s.tag;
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
          const kVal = lBuf[idx];
          if (kVal < 0) continue;

          const fVal = fBuf[idx];
          const ambient = crescentLight ? 0.04 : 0.14;
          let lum = Math.min(1, Math.pow(kVal + (crescentLight ? 0 : fVal * 0.25) + ambient, 0.78) * 1.25);

          // Give oceans slightly calmer ASCII density than continents on Earth
          if (preset === 'earth' && tBuf[idx] === 0) {
            lum *= 0.55;
          }

          const cIdx = clamp(Math.floor(lum * chars.length), 1, chars.length - 1);
          const mix = kVal / (kVal + fVal + 0.001);
          ctx.fillStyle = getColorForPreset(preset, tBuf[idx], lum, mix);
          ctx.fillText(chars[cIdx], x * cellW, y * cellH);
        }
      }
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        isVisible = entry.isIntersecting;
        if (isVisible && rafId === null) {
          rafId = requestAnimationFrame(drawFrame);
        }
      },
      { rootMargin: '250px' }
    );
    observer.observe(canvas);

    rafId = requestAnimationFrame(drawFrame);
    return () => {
      observer.disconnect();
      if (rafId !== null) cancelAnimationFrame(rafId);
    };
  }, [preset, cols, rows, cellW, cellH, rotSpeed, baseTilt, shortRamp, crescentLight, phase, samples]);

  return <canvas ref={canvasRef} className="pointer-events-none select-none" />;
}
