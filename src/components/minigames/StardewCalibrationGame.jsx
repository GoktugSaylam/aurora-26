import React, { useEffect, useRef, useState } from 'react';

const TRACK_H = 260;
const BAR_H = 74;
const TARGET_SIZE = 24;

/**
 * Stardew Valley Fishing-style Calibration Mini-Game for Task 06 (JİROSKOP / calibrate).
 * Hold Space or Mouse/Touch to thrust the green bar upward; release to let gravity pull it down.
 * Keep the drifting orbital target (✦) inside the green bar until calibration reaches 100%!
 */
export default function StardewCalibrationGame({ onSuccess }) {
  const [uiState, setUiState] = useState({
    barY: TRACK_H - BAR_H - 10,
    targetY: TRACK_H * 0.55,
    progress: 28,
    overlapping: false,
    won: false,
  });

  const holdingRef = useRef(false);
  const doneRef = useRef(false);
  const onSuccessRef = useRef(onSuccess);
  onSuccessRef.current = onSuccess;

  const simRef = useRef({
    barY: TRACK_H - BAR_H - 10,
    barV: 0,
    targetY: TRACK_H * 0.55,
    targetV: 0,
    targetGoalY: TRACK_H * 0.3,
    nextDecisionTimer: 0.6,
    progress: 28,
  });

  useEffect(() => {
    function onKeyDown(e) {
      if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
        e.preventDefault();
        holdingRef.current = true;
      }
    }
    function onKeyUp(e) {
      if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
        holdingRef.current = false;
      }
    }
    function onMouseUp() {
      holdingRef.current = false;
    }

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('mouseup', onMouseUp);
    window.addEventListener('touchend', onMouseUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('mouseup', onMouseUp);
      window.removeEventListener('touchend', onMouseUp);
    };
  }, []);

  useEffect(() => {
    let rafId;
    let lastTs = performance.now();

    function tick(ts) {
      rafId = requestAnimationFrame(tick);
      if (doneRef.current) return;

      const dt = Math.min(0.05, (ts - lastTs) / 1000);
      lastTs = ts;
      const s = simRef.current;

      // 1. Player green bar physics (Stardew thrust vs gravity + gentle wall bounce)
      const accel = holdingRef.current ? -620 : 540;
      s.barV += accel * dt;
      s.barV *= Math.pow(0.92, dt * 60); // light damping for responsive control
      s.barY += s.barV * dt;

      if (s.barY < 0) {
        s.barY = 0;
        s.barV = Math.abs(s.barV) * 0.25;
      } else if (s.barY > TRACK_H - BAR_H) {
        s.barY = TRACK_H - BAR_H;
        // Stardew bottom bounce
        s.barV = -Math.abs(s.barV) * 0.28;
        if (Math.abs(s.barV) < 18) s.barV = 0;
      }

      // 2. Drifting orbital target AI (smoothly darts between random altitudes)
      s.nextDecisionTimer -= dt;
      if (s.nextDecisionTimer <= 0) {
        const margin = 22;
        s.targetGoalY =
          margin + Math.random() * (TRACK_H - TARGET_SIZE - margin * 2);
        s.nextDecisionTimer = 0.85 + Math.random() * 1.15;
      }

      const diff = s.targetGoalY - s.targetY;
      s.targetV += Math.sign(diff) * Math.min(Math.abs(diff) * 5.2, 260) * dt;
      s.targetV *= Math.pow(0.9, dt * 60);
      s.targetY = Math.max(
        4,
        Math.min(TRACK_H - TARGET_SIZE - 4, s.targetY + s.targetV * dt)
      );

      // 3. Check overlap between green stabilizer bar and target star center
      const targetCenter = s.targetY + TARGET_SIZE / 2;
      const overlapping =
        targetCenter >= s.barY - 3 && targetCenter <= s.barY + BAR_H + 3;

      if (overlapping) {
        s.progress = Math.min(100, s.progress + 28 * dt);
      } else {
        s.progress = Math.max(0, s.progress - 12 * dt);
      }

      const won = s.progress >= 100;
      if (won && !doneRef.current) {
        doneRef.current = true;
        setUiState({
          barY: s.barY,
          targetY: s.targetY,
          progress: 100,
          overlapping: true,
          won: true,
        });
        setTimeout(() => {
          onSuccessRef.current?.();
        }, 550);
        return;
      }

      setUiState({
        barY: s.barY,
        targetY: s.targetY,
        progress: s.progress,
        overlapping,
        won: false,
      });
    }

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const errorDeg = Math.max(1, (12 - (uiState.progress / 100) * 11)).toFixed(1);

  return (
    <div
      onMouseDown={() => {
        holdingRef.current = true;
      }}
      onTouchStart={(e) => {
        e.preventDefault();
        holdingRef.current = true;
      }}
      className="space-y-3 select-none cursor-pointer"
    >
      <div className="text-[11px] text-slate-400 text-center">
        <strong className="text-slate-200">[SPACE] veya [SOL TIK]</strong> basılı tutarak yeşil çubuğu yükselt,
        bırakarak indir. Hedef yıldızı (<span className="text-amber-300">✦</span>) çubuğun içinde tut!
      </div>

      {/* Main Stardew Column + Right Progress Meter */}
      <div className="flex items-center justify-center gap-5 py-2 bg-[#040712] border border-slate-800">
        {/* Vertical Calibration Tube */}
        <div
          style={{ height: `${TRACK_H}px` }}
          className="relative w-16 border-2 border-slate-600 bg-[#070d1f] overflow-hidden"
        >
          {/* Subtle ASCII ruler marks along tube */}
          <div
            aria-hidden="true"
            className="absolute inset-0 flex flex-col justify-between py-2 px-1 text-[9px] text-slate-700 pointer-events-none"
          >
            <span>--</span>
            <span>--</span>
            <span>--</span>
            <span>--</span>
            <span>--</span>
            <span>--</span>
          </div>

          {/* Player Controlled Green Calibration Bar */}
          <div
            style={{
              top: `${uiState.barY}px`,
              height: `${BAR_H}px`,
            }}
            className={`absolute left-1 right-1 border-2 transition-colors duration-75 flex items-center justify-center text-[10px] ${
              uiState.overlapping
                ? 'border-emerald-300 bg-emerald-400/35 text-emerald-200 shadow-[0_0_12px_rgba(52,211,153,0.45)]'
                : 'border-emerald-600/70 bg-emerald-900/25 text-emerald-600'
            }`}
          >
            <span className="opacity-60">═══</span>
          </div>

          {/* Drifting Orbital Target Beacon (Fish equivalent) */}
          <div
            style={{
              top: `${uiState.targetY}px`,
              height: `${TARGET_SIZE}px`,
            }}
            className="absolute inset-x-0 flex items-center justify-center pointer-events-none"
          >
            <span
              className={`text-base font-bold ${
                uiState.overlapping ? 'text-yellow-300 scale-110' : 'text-red-400'
              } transition-transform`}
            >
              ✦
            </span>
          </div>
        </div>

        {/* Right-Side Progress Fill Bar (0% -> 100%) */}
        <div className="flex flex-col items-center gap-1.5">
          <div
            style={{ height: `${TRACK_H}px` }}
            className="relative w-5 border border-slate-600 bg-[#070d1f] flex flex-col justify-end overflow-hidden"
          >
            <div
              style={{ height: `${uiState.progress}%` }}
              className={`w-full transition-colors ${
                uiState.progress > 70
                  ? 'bg-emerald-400'
                  : uiState.progress > 35
                  ? 'bg-yellow-300'
                  : 'bg-red-500'
              }`}
            />
          </div>
        </div>

        {/* Live Telemetry Readout */}
        <div className="w-28 text-[11px] space-y-2 text-left">
          <div>
            <div className="text-slate-500 text-[10px]">KALİBRASYON</div>
            <div className="text-emerald-300 font-bold text-sm">
              %{Math.round(uiState.progress)}
            </div>
          </div>
          <div>
            <div className="text-slate-500 text-[10px]">SAPMA AÇISI</div>
            <div className="text-slate-200 font-bold">
              {errorDeg}° <span className="text-slate-500 text-[10px]">(hedef 1°)</span>
            </div>
          </div>
          <div className="text-[10px]">
            {uiState.won ? (
              <span className="text-emerald-400 font-bold">✓ KİLİTLENDİ!</span>
            ) : uiState.overlapping ? (
              <span className="text-emerald-400">● HİZALANDI</span>
            ) : (
              <span className="text-red-400">○ HEDEF KAÇIYOR</span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
