import React, { useEffect, useRef, useState } from 'react';

/**
 * 1. O₂ POMPASI — Rapidly mash SPACE (Button Mashing) to pump pressure to 100%
 */
export function OxygenPumpGame({ initialValue = 35, onSuccess }) {
  const [pressure, setPressure] = useState(() => Math.min(85, Math.max(15, initialValue)));
  const [won, setWon] = useState(false);

  const valRef = useRef(Math.min(85, Math.max(15, initialValue)));
  const doneRef = useRef(false);
  const onSuccessRef = useRef(onSuccess);
  onSuccessRef.current = onSuccess;

  function pumpOnce() {
    if (doneRef.current) return;
    valRef.current = Math.min(100, valRef.current + 10);
    setPressure(valRef.current);

    if (valRef.current >= 100) {
      doneRef.current = true;
      setWon(true);
      setTimeout(() => onSuccessRef.current?.(), 420);
    }
  }

  useEffect(() => {
    function onKeyDown(e) {
      if (e.code === 'Space' && !e.repeat) {
        e.preventDefault();
        pumpOnce();
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    let rafId;
    let lastTs = performance.now();

    function tick(ts) {
      rafId = requestAnimationFrame(tick);
      if (doneRef.current) return;
      const dt = Math.min(0.05, (ts - lastTs) / 1000);
      lastTs = ts;

      valRef.current = Math.max(10, valRef.current - 11 * dt);
      setPressure(valRef.current);
    }

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, []);


  return (
    <div className="space-y-3 select-none text-center">
      <div className="text-[11px] text-slate-300">
        <strong className="text-cyan-300">[SPACE]</strong> tuşuna <strong>hızlı hızlı art arda basarak</strong>{' '}
        O₂ basıncını %100&apos;e pompala!
      </div>

      <div className="p-4 bg-[#040712] border border-slate-800 space-y-2">
        <div className="text-sm font-bold text-cyan-300">
          BASINÇ: %{Math.round(pressure)}
        </div>
        <div className="relative h-5 border border-slate-600 bg-[#0a1024] overflow-hidden">
          <div
            style={{ width: `${pressure}%` }}
            className="absolute inset-y-0 left-0 bg-cyan-400/80"
          />
        </div>
        {won && (
          <div className="text-xs text-emerald-400 font-bold pt-1">
            ✓ BASINÇ %100 DENGELENDİ!
          </div>
        )}
      </div>

      <button
        onClick={pumpOnce}
        className="w-full py-2 border border-cyan-500/60 bg-cyan-950/40 hover:bg-cyan-900/50 text-cyan-200 font-bold text-xs cursor-pointer active:scale-[0.98]"
      >
        [ POMPALA — HIZLI HIZLI SPACE BAS ]
      </button>
    </div>
  );
}

/**
 * 2. YEDEK ŞALTER — Press SPACE at the exact timing when the sweeping cursor hits the green target zone (2 hits)
 */
export function BreakerTimingGame({ onSuccess, onMiss }) {
  const [pos, setPos] = useState(15);
  const [hits, setHits] = useState(0);
  const [flash, setFlash] = useState(null); // 'hit' | 'miss' | null
  const [won, setWon] = useState(false);

  const posRef = useRef(15);
  const dirRef = useRef(1);
  const hitsRef = useRef(0);
  const doneRef = useRef(false);
  const onSuccessRef = useRef(onSuccess);
  onSuccessRef.current = onSuccess;

  const onMissRef = useRef(onMiss);
  onMissRef.current = onMiss;

  const ZONE_MIN = 38;
  const ZONE_MAX = 62;
  const REQUIRED_HITS = 2;

  function attemptLock() {
    if (doneRef.current) return;
    const p = posRef.current;
    if (p >= ZONE_MIN && p <= ZONE_MAX) {
      const nextHits = hitsRef.current + 1;
      hitsRef.current = nextHits;
      setHits(nextHits);
      setFlash('hit');
      setTimeout(() => setFlash(null), 260);

      if (nextHits >= REQUIRED_HITS) {
        doneRef.current = true;
        setWon(true);
        setTimeout(() => onSuccessRef.current?.(), 420);
      }
    } else {
      onMissRef.current?.();
      setFlash('miss');
      setTimeout(() => setFlash(null), 260);
    }
  }

  useEffect(() => {
    function onKeyDown(e) {
      if (e.code === 'Space' && !e.repeat) {
        e.preventDefault();
        attemptLock();
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    let rafId;
    let lastTs = performance.now();

    function tick(ts) {
      rafId = requestAnimationFrame(tick);
      if (doneRef.current) return;
      const dt = Math.min(0.05, (ts - lastTs) / 1000);
      lastTs = ts;

      const speed = hitsRef.current === 0 ? 115 : 155;
      posRef.current += dirRef.current * speed * dt;
      if (posRef.current >= 98) {
        posRef.current = 98;
        dirRef.current = -1;
      } else if (posRef.current <= 2) {
        posRef.current = 2;
        dirRef.current = 1;
      }
      setPos(posRef.current);
    }

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, []);

  return (
    <div className="space-y-3 select-none text-center">
      <div className="text-[11px] text-slate-300">
        İbre ortadaki <span className="text-emerald-400 font-bold">YEŞİL BÖLGEYE</span> geldiği anda{' '}
        <strong className="text-amber-300">[SPACE]</strong> tuşuna bas! ({hits}/{REQUIRED_HITS})
      </div>

      <div
        className={`p-4 bg-[#040712] border transition-colors space-y-3 ${
          flash === 'hit'
            ? 'border-emerald-400'
            : flash === 'miss'
            ? 'border-red-500'
            : 'border-slate-800'
        }`}
      >
        {/* Timing Track */}
        <div className="relative h-8 bg-[#091024] border border-slate-700 overflow-hidden">
          {/* Target Green Window */}
          <div
            style={{
              left: `${ZONE_MIN}%`,
              width: `${ZONE_MAX - ZONE_MIN}%`,
            }}
            className="absolute inset-y-0 bg-emerald-500/30 border-x-2 border-emerald-400 flex items-center justify-center text-[10px] text-emerald-300 font-bold"
          >
            HEDEF
          </div>

          {/* Moving Needle */}
          <div
            style={{ left: `${pos}%` }}
            className="absolute inset-y-0 w-1.5 -translate-x-1/2 bg-white shadow-[0_0_8px_#fff]"
          />
        </div>

        <div className="text-xs">
          {won ? (
            <span className="text-emerald-400 font-bold">✓ ŞALTER KİLİTLENDİ — STABİLİTE %100!</span>
          ) : flash === 'miss' ? (
            <span className="text-red-400">✕ Iskaladın, yeşil bölgede yakala! (−4 stabilite)</span>
          ) : flash === 'hit' ? (
            <span className="text-emerald-300">✓ İsabet! Son 1 kilit kaldı!</span>
          ) : (
            <span className="text-slate-400">Kilit Sayısı: {hits} / {REQUIRED_HITS}</span>
          )}
        </div>
      </div>

      <button
        onClick={attemptLock}
        className="w-full py-2 border border-amber-500/60 bg-amber-950/40 hover:bg-amber-900/50 text-amber-200 font-bold text-xs cursor-pointer"
      >
        [ TAM ZAMANINDA YAKALA (SPACE) ]
      </button>
    </div>
  );
}

/**
 * 3. TERMOSTAT — Hold SPACE to heat up and RELEASE inside the green 20.5°C - 24.5°C comfort zone!
 */
export function ThermostatHoldGame({ initialTemp = 15, onSuccess, onMiss }) {
  const MIN_T = 10;
  const MAX_T = 30;
  const TARGET_MIN = 20.5;
  const TARGET_MAX = 24.5;

  const startVal = Math.min(18, Math.max(MIN_T, initialTemp));
  const [temp, setTemp] = useState(startVal);
  const [message, setMessage] = useState('Isıtmak için SPACE tuşuna basılı tutun...');
  const [won, setWon] = useState(false);

  const tempRef = useRef(startVal);
  const holdingRef = useRef(false);
  const wasHoldingRef = useRef(false);
  const doneRef = useRef(false);
  const onSuccessRef = useRef(onSuccess);
  onSuccessRef.current = onSuccess;

  const onMissRef = useRef(onMiss);
  onMissRef.current = onMiss;

  function startHold() {
    if (doneRef.current) return;
    holdingRef.current = true;
    wasHoldingRef.current = true;
    setMessage('Yeşil aralığa (21°C - 24°C) gelince BIRAK!');
  }

  function releaseHold() {
    if (doneRef.current || !wasHoldingRef.current) return;
    holdingRef.current = false;
    wasHoldingRef.current = false;

    const t = tempRef.current;
    if (t >= TARGET_MIN && t <= TARGET_MAX) {
      doneRef.current = true;
      setWon(true);
      setMessage('✓ Kabin sıcaklığı 22.0°C olarak sabitlendi!');
      setTimeout(() => onSuccessRef.current?.(), 420);
    } else if (t < TARGET_MIN) {
      onMissRef.current?.();
      setMessage('Çok erken bıraktın (hâlâ soğuk)! Tekrar basılı tut. (−1.5°C ceza)');
    } else {
      onMissRef.current?.();
      setMessage('Fazla ısıttın! Biraz soğumasını bekleyip yeşil bölgede bırak. (−1.5°C ceza)');
    }
  }

  useEffect(() => {
    function onKeyDown(e) {
      if (e.code === 'Space') {
        e.preventDefault();
        if (!e.repeat) startHold();
      }
    }
    function onKeyUp(e) {
      if (e.code === 'Space') {
        e.preventDefault();
        releaseHold();
      }
    }
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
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

      const rate = holdingRef.current ? 14.5 : -9.5;
      tempRef.current = Math.max(MIN_T, Math.min(MAX_T, tempRef.current + rate * dt));
      setTemp(tempRef.current);
    }

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const pct = ((temp - MIN_T) / (MAX_T - MIN_T)) * 100;
  const zoneLeft = ((TARGET_MIN - MIN_T) / (MAX_T - MIN_T)) * 100;
  const zoneWidth = ((TARGET_MAX - TARGET_MIN) / (MAX_T - MIN_T)) * 100;
  const inZone = temp >= TARGET_MIN && temp <= TARGET_MAX;

  return (
    <div className="space-y-3 select-none text-center">
      <div className="text-[11px] text-slate-300">
        <strong className="text-orange-300">[SPACE] BASILI TUT</strong> → Sıcaklık yükselir. Tam{' '}
        <span className="text-emerald-400 font-bold">21°C–24°C YEŞİL ARALIKTAYKEN</span> tuşu bırak!
      </div>

      <div className="p-4 bg-[#040712] border border-slate-800 space-y-3">
        <div
          className={`text-base font-bold ${
            inZone ? 'text-emerald-400' : temp > TARGET_MAX ? 'text-red-400' : 'text-sky-300'
          }`}
        >
          {temp.toFixed(1)} °C
        </div>

        {/* Temperature Bar */}
        <div className="relative h-7 bg-[#091024] border border-slate-700 overflow-hidden">
          <div
            style={{ left: `${zoneLeft}%`, width: `${zoneWidth}%` }}
            className="absolute inset-y-0 bg-emerald-500/30 border-x-2 border-emerald-400 z-10 flex items-center justify-center text-[9px] text-emerald-200 font-bold"
          >
            22°C
          </div>

          <div
            style={{ width: `${pct}%` }}
            className={`h-full transition-colors ${
              inZone ? 'bg-emerald-400/70' : temp > TARGET_MAX ? 'bg-red-500/70' : 'bg-sky-500/60'
            }`}
          />
        </div>

        <div className={`text-xs ${won ? 'text-emerald-400 font-bold' : 'text-slate-400'}`}>
          {message}
        </div>
      </div>

      <button
        onMouseDown={startHold}
        onMouseUp={releaseHold}
        onTouchStart={(e) => {
          e.preventDefault();
          startHold();
        }}
        onTouchEnd={(e) => {
          e.preventDefault();
          releaseHold();
        }}
        className="w-full py-2 border border-orange-500/60 bg-orange-950/40 hover:bg-orange-900/50 text-orange-200 font-bold text-xs cursor-pointer"
      >
        [ ISITMAK İÇİN BASILI TUT &amp; YEŞİLDE BIRAK (SPACE) ]
      </button>
    </div>
  );
}
