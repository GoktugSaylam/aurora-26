import React, { useEffect, useRef, useState } from 'react';
import {
  IDLE_MAN_DELAY,
  IDLE_MAN_FRAMES,
  WALKING_MAN_DELAY,
  WALKING_MAN_FRAMES,
} from '../data/walkingManFrames';
import StardewCalibrationGame from './minigames/StardewCalibrationGame';
import TerminalTypingGame from './minigames/TerminalTypingGame';
import StoryGameGate from './minigames/StoryGameGate';
import {
  OxygenPumpGame,
  BreakerTimingGame,
  ThermostatHoldGame,
} from './minigames/SideMaintenanceGames';
import TaskSetupPanel from './minigames/TaskSetupPanel';
import { TASK_STORIES } from '../data/taskStories';
import { formatSimClock, getOxygenRate } from '../engine/simulation';

const ROOM_W = 1160;
const ROOM_H = 540;
const FLOOR_Y = 495;

const PLATFORMS = [
  // Main lower deck
  { id: 'floor', x: 0, y: FLOOR_Y, w: ROOM_W },
  // Center mid-step bridge (holds TERMOSTAT & connects to upper catwalks)
  { id: 'mid-bridge', x: 460, y: 372, w: 240 },
  // Left upper catwalk
  { id: 'catwalk-left', x: 40, y: 250, w: 345 },
  // Right upper catwalk
  { id: 'catwalk-right', x: 775, y: 250, w: 345 },
];

/**
 * 8 Sequential Main Task Machines (Ordered 01 -> 08)
 */
export const TASK_SEQUENCE = [
  {
    id: 'scan',
    kind: 'main',
    code: '01',
    shortLabel: 'TARAYICI',
    title: '01 // Güç Hattı Tarayıcısı (scan)',
    x: 125,
    y: 250,
    ascii: `  .---[SCAN]---.
  |  /\\  /\\    |
  | /  \\/  \\__ |
  | [========] |
  |  o  ||  o  |
 _||____||____||_`,
  },
  {
    id: 'power_fix',
    kind: 'main',
    code: '02',
    shortLabel: 'SİGORTA',
    title: '02 // Ana Sigorta Panosu (power_fix)',
    x: 295,
    y: 250,
    ascii: ` +==[28V-BUS]==+
 | [|] /\\/\\ [|]|
 |  |  \\  /  | |
 |  +--|##|--+ |
 |  [SIGORTA]  |
 +=============+`,
  },
  {
    id: 'life_fix',
    kind: 'main',
    code: '03',
    shortLabel: 'FİLTRE',
    title: '03 // Yaşam Destek CO₂ Filtresi (life_fast / life_eco)',
    x: 295,
    y: FLOOR_Y,
    ascii: `  .==.____.==.
 ( O2 )--(CO2 )
 | || |  | ## |
 | || |==| ## |
 | || |  | ## |
 \`===='  \`===='`,
  },
  {
    id: 'comms_fix',
    kind: 'main',
    code: '04',
    shortLabel: 'TELSİZ',
    title: '04 // İletişim & Uydu Anteni (comms_fix)',
    x: 115,
    y: FLOOR_Y,
    ascii: `     .-"""-.
    /   o   \\
    \`--.|.--'
  .====||====.
  | :::||::: |
  | [TELSIZ] |
  +----------+`,
  },
  {
    id: 'attitude_fix',
    kind: 'main',
    code: '05',
    shortLabel: 'KART',
    title: '05 // Yönelim Kontrol Kartı Ünitesi (attitude_fix)',
    x: 865,
    y: 250,
    ascii: ` .------------.
 | :: [KART]  |
 | +--------+ |
 | | |||||| | |
 | +--------+ |
 | o  o  o  o |
 \`------------'`,
  },
  {
    id: 'calibrate',
    kind: 'main',
    code: '06',
    shortLabel: 'JİROSKOP',
    title: '06 // 3-Eksenli Yönelim Jiroskopu (calibrate)',
    x: 1040,
    y: 250,
    ascii: `    .------.
  .'  .--.  '.
 |   ( +  )   |
  '.  '--'  .'
    '------'
    _[____]_`,
  },
  {
    id: 'dock_fix',
    kind: 'main',
    code: '07',
    shortLabel: 'KİLİT',
    title: '07 // Kapsül Ayrılış Hava Kilidi (dock_fix)',
    x: 855,
    y: FLOOR_Y,
    ascii: `  .==========.
 /|   .--.   |\\
 ||  ( () )  ||
 ||   '--'   ||
 ||  [KILIT] ||
 \`============'`,
  },
  {
    id: 'verify',
    kind: 'main',
    code: '08',
    shortLabel: 'DOĞRULA',
    title: '08 // Dönüş Doğrulama Ana Konsolu (verify)',
    x: 1040,
    y: FLOOR_Y,
    ascii: ` .-----..-----.
 |[===]||[===]|
 |'---'  '---'|
 | :::::::::: |
/  [DOGRULA]   \\
\`--------------'`,
  },
];

/**
 * 3 Ongoing Side-Maintenance Units to keep Station Vitals above critical thresholds!
 */
export const SIDE_MACHINES = [
  {
    id: 'side_o2',
    kind: 'side',
    vitalKey: 'o2Pressure',
    shortLabel: 'O2 POMPASI',
    title: 'YAN BAKIM // O₂ Basınç Pompası (Hızlı SPACE)',
    x: 465,
    y: FLOOR_Y,
    ascii: `   __[T]__
  |  O2   |
  | [===] |
  |__|||__|`,
  },
  {
    id: 'side_temp',
    kind: 'side',
    vitalKey: 'cabinTemp',
    shortLabel: 'TERMOSTAT',
    title: 'YAN BAKIM // Kabin Isıtıcı Termostatı (Basılı Tut & Bırak)',
    x: 580,
    y: 372,
    ascii: `  .-[22C]-.
  | (SSS) |
  | [|||] |
  '-------'`,
  },
  {
    id: 'side_breaker',
    kind: 'side',
    vitalKey: 'lineStability',
    shortLabel: 'ŞALTER',
    title: 'YAN BAKIM // Hat Stabilite Şalteri (Zamanlamalı SPACE)',
    x: 695,
    y: FLOOR_Y,
    ascii: `  .-[BUS]-.
  |  /|   |
  | [===] |
  '-------'`,
  },
];

const ALL_INTERACTABLES = [...TASK_SEQUENCE, ...SIDE_MACHINES];

function VitalBar({ pct, critical }) {
  const w = Math.max(0, Math.min(100, pct));
  return (
    <span className="inline-block w-20 h-2 border border-slate-600 bg-[#0a1024] align-middle relative overflow-hidden">
      <span
        style={{ width: `${w}%` }}
        className={`absolute inset-y-0 left-0 ${critical ? 'bg-red-500' : w < 50 ? 'bg-yellow-300' : 'bg-cyan-400'}`}
      />
    </span>
  );
}

function asciiMiniBar(pct, len = 8) {
  const filled = Math.round(( Math.max(0, Math.min(100, pct)) / 100) * len);
  return '█'.repeat(filled) + '░'.repeat(Math.max(0, len - filled));
}

/**
 * Live moving 3D ASCII Starfield clipped inside the Station's Panoramic Orbital Window
 */
function OrbitalWindowStarfield({ width = 340, height = 148 }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const dpr = window.devicePixelRatio || 1;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;

    const cellW = 7;
    const cellH = 12;
    const cols = Math.floor(width / cellW);
    const rows = Math.floor(height / cellH);
    const charset = ' .:+*#@';
    const fov = 38;
    const speed = 0.45;

    const makeStar = (far = false) => ({
      x: 0.95 * (2 * Math.random() - 1),
      y: 0.95 * (2 * Math.random() - 1),
      z: far ? 1.2 + 1.8 * Math.random() : 0.2 + 2.8 * Math.random(),
    });

    const stars = Array.from({ length: 55 }, () => makeStar(false));
    let lastTs = performance.now();
    let rafId;

    function render(ts) {
      const dt = Math.min(0.05, (ts - lastTs) / 1000);
      lastTs = ts;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);
      ctx.font = `${cellH - 1}px "JetBrains Mono", Consolas, monospace`;
      ctx.textBaseline = 'top';

      const hc = cols / 2;
      const hr = rows / 2;
      const fovY = fov * (rows / cols);

      for (let i = 0; i < stars.length; i++) {
        const s = stars[i];
        s.z -= dt * speed;
        if (s.z <= 0.12) {
          stars[i] = makeStar(true);
          continue;
        }
        const sx = Math.floor(hc + (s.x / s.z) * fov);
        const sy = Math.floor(hr + (s.y / s.z) * fovY);
        if (sx < 0 || sx >= cols || sy < 0 || sy >= rows) continue;

        const t = Math.max(0, Math.min(1, (3 - s.z) / 2.8));
        const ch = charset[Math.min(charset.length - 1, Math.floor(t * charset.length))];
        if (ch !== ' ') {
          const alpha = 0.3 + t * 0.65;
          ctx.fillStyle = `rgba(215, 232, 255, ${alpha.toFixed(2)})`;
          ctx.fillText(ch, sx * cellW, sy * cellH);
        }
      }

      rafId = requestAnimationFrame(render);
    }

    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, [width, height]);

  return <canvas ref={canvasRef} className="block pointer-events-none select-none" />;
}

const CHAR_COLLIDE_W = 30;

export default function StationPlatformerView({
  completedIds,
  vitals,
  onUpdateVitals,
  simState,
  onExecuteTask,
  onClose,
  onOpenBriefing,
  onPenaltyMinutes,
}) {
  const [player, setPlayer] = useState({
    x: 580,
    y: FLOOR_Y,
    facing: 1,
    walking: false,
    airborne: false,
  });
  const [frameIdx, setFrameIdx] = useState(0);
  const [idleIdx, setIdleIdx] = useState(0);
  const [nearbyObjId, setNearbyObjId] = useState(null);
  const [activeObj, setActiveObj] = useState(null);
  const [previewPlaying, setPreviewPlaying] = useState(false);
  const [taskPhase, setTaskPhase] = useState('setup');
  const [chosen, setChosen] = useState(null);
  const [screenShake, setScreenShake] = useState(false);
  const penaltyRef = useRef(0);
  const shakeTimerRef = useRef(null);

  function triggerShake() {
    setScreenShake(false);
    requestAnimationFrame(() => {
      setScreenShake(true);
      if (shakeTimerRef.current) clearTimeout(shakeTimerRef.current);
      shakeTimerRef.current = setTimeout(() => setScreenShake(false), 450);
    });
  }

  function handleTypo() {
    penaltyRef.current += 1;
  }

  function handleBreakerMiss() {
    onUpdateVitals((v) => ({ ...v, lineStability: Math.max(5, v.lineStability - 4) }));
  }

  function handleTempMiss() {
    onUpdateVitals((v) => ({ ...v, cabinTemp: Math.max(10.5, v.cabinTemp - 1.5) }));
  }

  useEffect(() => {
    setTaskPhase('setup');
    setChosen(null);
    penaltyRef.current = 0;
  }, [activeObj]);

  function handleSetupConfirm(botId, actionId) {
    setChosen({ botId, actionId });
    setTaskPhase('playing');
  }

  function finishMainTask() {
    triggerShake();
    if (!previewPlaying && chosen && activeObj) {
      onExecuteTask(chosen.botId, chosen.actionId, activeObj.id, penaltyRef.current);
    }
    closeObjectModal();
  }

  const physRef = useRef({
    x: 580,
    y: FLOOR_Y,
    vx: 0,
    vy: 0,
    onGround: true,
    facing: 1,
  });
  const keysRef = useRef({});
  const activeObjRef = useRef(null);
  activeObjRef.current = activeObj;

  const completedRef = useRef(completedIds);
  completedRef.current = completedIds;

  function openObjectModal(obj) {
    keysRef.current = {};
    setPreviewPlaying(false);
    setActiveObj(obj);
  }

  function closeObjectModal() {
    keysRef.current = {};
    setPreviewPlaying(false);
    setActiveObj(null);
  }

  // Determine the single active ("green") main task in sequential order
  const currentStepIndex = TASK_SEQUENCE.findIndex((t) => !completedIds.includes(t.id));
  const currentActiveTask = currentStepIndex >= 0 ? TASK_SEQUENCE[currentStepIndex] : null;

  // Check if any vehicle vital has dropped below critical threshold!
  const o2Critical = vitals.o2Pressure < 30;
  const stabilityCritical = vitals.lineStability < 30;
  const tempCritical = vitals.cabinTemp < 14.5;
  const anyVitalCritical = o2Critical || stabilityCritical || tempCritical;

  function getTaskState(obj, idx) {
    if (completedIds.includes(obj.id)) return 'done'; // SARI (Yellow)
    if (idx === currentStepIndex) return 'active'; // YEŞİL (Green)
    return 'locked'; // KIRMIZI (Red)
  }

  // Continuous live drain of the 3 vehicle vitals while inside Aurora-26
  useEffect(() => {
    const interval = setInterval(() => {
      // Slow drain down while a modal is open so player isn't unfairly ambushed mid-typing
      const modalFactor = activeObjRef.current ? 0.25 : 1.0;
      const powerFixed = completedRef.current.includes('power_fix');
      const lifeFixed = completedRef.current.includes('life_fix');

      const o2Drop = (lifeFixed ? 0.75 : 2.1) * 0.5 * modalFactor;
      const stabDrop = (powerFixed ? 0.65 : 1.9) * 0.5 * modalFactor;
      const tempDrop = 0.21 * 0.5 * modalFactor;

      onUpdateVitals((prev) => ({
        o2Pressure: Math.max(5, prev.o2Pressure - o2Drop),
        lineStability: Math.max(5, prev.lineStability - stabDrop),
        cabinTemp: Math.max(10.5, prev.cabinTemp - tempDrop),
      }));
    }, 500);

    return () => clearInterval(interval);
  }, [onUpdateVitals]);

  // Cycle 17 walking frames while walking, or 4 upright breathing idle frames while standing still
  useEffect(() => {
    if (player.walking) {
      const timer = setInterval(() => {
        setFrameIdx((prev) => (prev + 1) % WALKING_MAN_FRAMES.length);
      }, WALKING_MAN_DELAY);
      return () => clearInterval(timer);
    }
    setFrameIdx(0);
    if (!player.airborne) {
      const idleTimer = setInterval(() => {
        setIdleIdx((prev) => (prev + 1) % IDLE_MAN_FRAMES.length);
      }, IDLE_MAN_DELAY);
      return () => clearInterval(idleTimer);
    }
  }, [player.walking, player.airborne]);

  useEffect(() => {
    function onKeyDown(e) {
      if (e.key === 'Escape') {
        if (activeObjRef.current) {
          closeObjectModal();
        } else {
          onClose();
        }
        return;
      }

      if (activeObjRef.current) return;

      if (e.key === 'e' || e.key === 'E') {
        const p = physRef.current;
        // Pick the closest interactable machine within range
        let best = null;
        let bestDist = Infinity;
        for (const o of ALL_INTERACTABLES) {
          const dx = Math.abs(o.x - p.x);
          const dy = Math.abs(o.y - p.y);
          if (dx < 56 && dy < 42 && dx + dy < bestDist) {
            best = o;
            bestDist = dx + dy;
          }
        }
        if (best) {
          openObjectModal(best);
          return;
        }
      }

      keysRef.current[e.code] = true;
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
        e.preventDefault();
      }
    }

    function onKeyUp(e) {
      keysRef.current[e.code] = false;
    }

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [onClose]);

  // 60 FPS Side-View Platformer Physics Loop
  useEffect(() => {
    let rafId;

    function tick() {
      rafId = requestAnimationFrame(tick);
      if (activeObjRef.current) return;

      const k = keysRef.current;
      const p = physRef.current;

      const left = k.ArrowLeft || k.KeyA;
      const right = k.ArrowRight || k.KeyD;
      const jump = k.Space || k.ArrowUp || k.KeyW;
      const drop = k.ArrowDown || k.KeyS;

      const speed = 4.6;
      if (left && !right) {
        p.vx = -speed;
        p.facing = -1;
      } else if (right && !left) {
        p.vx = speed;
        p.facing = 1;
      } else {
        p.vx = 0;
      }

      if (jump && p.onGround) {
        p.vy = -12.6;
        p.onGround = false;
      }

      if (drop && p.onGround && p.y < FLOOR_Y) {
        p.y += 6;
        p.onGround = false;
      }

      const prevY = p.y;
      p.vy += 0.5;
      p.x = Math.max(36, Math.min(ROOM_W - 36, p.x + p.vx));
      p.y += p.vy;

      p.onGround = false;
      if (p.vy >= 0) {
        for (const plat of PLATFORMS) {
          const withinX =
            p.x + CHAR_COLLIDE_W * 0.35 >= plat.x &&
            p.x - CHAR_COLLIDE_W * 0.35 <= plat.x + plat.w;
          if (withinX && prevY <= plat.y + 3 && p.y >= plat.y) {
            p.y = plat.y;
            p.vy = 0;
            p.onGround = true;
            break;
          }
        }
      }

      if (p.y > FLOOR_Y) {
        p.y = FLOOR_Y;
        p.vy = 0;
        p.onGround = true;
      }

      let best = null;
      let bestDist = Infinity;
      for (const o of ALL_INTERACTABLES) {
        const dx = Math.abs(o.x - p.x);
        const dy = Math.abs(o.y - p.y);
        if (dx < 56 && dy < 42 && dx + dy < bestDist) {
          best = o;
          bestDist = dx + dy;
        }
      }
      setNearbyObjId(best ? best.id : null);

      setPlayer({
        x: p.x,
        y: p.y,
        facing: p.facing,
        walking: Math.abs(p.vx) > 0.1 && p.onGround,
        airborne: !p.onGround,
      });
    }

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const activeModalIdx =
    activeObj && activeObj.kind === 'main'
      ? TASK_SEQUENCE.findIndex((t) => t.id === activeObj.id)
      : -1;
  const activeModalState =
    activeObj && activeModalIdx >= 0 ? getTaskState(activeObj, activeModalIdx) : null;

  const tempNormPct = ((vitals.cabinTemp - 10) / 14) * 100;

  return (
    <div
      className={`fixed inset-0 z-50 bg-[#050814]/90 backdrop-blur-xs flex flex-col items-center justify-center p-2 sm:p-4 select-none ${
        screenShake ? 'animate-shake' : ''
      }`}
    >
      {/* Top Header Bar */}
      <div className="w-full max-w-[1160px] flex flex-wrap items-center justify-between gap-2 mb-1.5 text-xs text-slate-400">
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-slate-200 tracking-[0.2em] font-bold">
            AURORA-26 // İÇ GÜVERTE
          </span>
          <span className="text-slate-300">
            🕒 {formatSimClock(simState.meta.as_of, simState.mission.elapsed_min)} ({simState.mission.departure_deadline_min - simState.mission.elapsed_min} dk)
            {' · '}⚡ {simState.resources.energy_units}
            {' · '}🫧 {simState.resources.oxygen_units} (-{getOxygenRate(simState)}/dk)
          </span>
          <span className="hidden xl:inline text-slate-500">
            [A/D: Yürü] [W/Space: Zıpla] [S: Alt kat] [E: Kullan]
          </span>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={onOpenBriefing}
            className="px-3 py-1 border border-emerald-500/40 hover:border-emerald-400 text-emerald-300 hover:text-emerald-200 bg-[#050814] cursor-pointer"
          >
            [ brifing ]
          </button>
          <button
            onClick={onClose}
            className="px-3 py-1 border border-slate-700 hover:border-slate-400 text-slate-300 hover:text-white bg-[#050814] cursor-pointer"
          >
            [ ← dış uzaya dön ]
          </button>
        </div>
      </div>

      {/* Live Station Vitals Strip (Must keep above threshold via Side-Maintenance Units!) */}
      <div className="w-full max-w-[1160px] mb-1.5 px-3 py-1.5 border border-slate-800 bg-[#060a17] flex flex-wrap items-center justify-between gap-3 text-[11px]">
        <div className="flex flex-wrap items-center gap-4">
          <span className="text-slate-400 uppercase tracking-wider">Araç Sabitleri:</span>

          <button
            onClick={() => openObjectModal(SIDE_MACHINES[0])}
            className={`cursor-pointer flex items-center gap-1.5 ${
              o2Critical ? 'text-red-400 font-bold animate-pulse' : 'text-cyan-300'
            }`}
            title="O₂ Pompası yan görevini aç"
          >
            <span>O₂ BASINCI</span>
            <VitalBar pct={vitals.o2Pressure} critical={o2Critical} />
            <span>%{Math.round(vitals.o2Pressure)}</span>
            {o2Critical && <span className="bg-red-500 text-white px-1 text-[9px]">KRİTİK!</span>}
          </button>

          <button
            onClick={() => openObjectModal(SIDE_MACHINES[2])}
            className={`cursor-pointer flex items-center gap-1.5 ${
              stabilityCritical ? 'text-red-400 font-bold animate-pulse' : 'text-cyan-300'
            }`}
            title="Yedek Şalter yan görevini aç"
          >
            <span>STABİLİTE</span>
            <VitalBar pct={vitals.lineStability} critical={stabilityCritical} />
            <span>%{Math.round(vitals.lineStability)}</span>
            {stabilityCritical && (
              <span className="bg-red-500 text-white px-1 text-[9px]">KRİTİK!</span>
            )}
          </button>

          <button
            onClick={() => openObjectModal(SIDE_MACHINES[1])}
            className={`cursor-pointer flex items-center gap-1.5 ${
              tempCritical ? 'text-red-400 font-bold animate-pulse' : 'text-cyan-300'
            }`}
            title="Termostat yan görevini aç"
          >
            <span>SICAKLIK</span>
            <VitalBar pct={tempNormPct} critical={tempCritical} />
            <span>{vitals.cabinTemp.toFixed(1)}°C</span>
            {tempCritical && <span className="bg-red-500 text-white px-1 text-[9px]">SOĞUK!</span>}
          </button>
        </div>

        {anyVitalCritical && (
          <span className="text-red-400 font-bold text-[11px]">
            ⚠ Sabitleri yükseltmeden ana görev yapılamaz!
          </span>
        )}
      </div>

      {/* Color Legend & Current Active Step Indicator Bar */}
      <div className="w-full max-w-[1160px] mb-2 px-3 py-1.5 border border-slate-800 bg-[#070c1c] flex flex-wrap items-center justify-between gap-3 text-[11px]">
        <div className="flex flex-wrap items-center gap-3.5">
          <span className="flex items-center gap-1.5 text-emerald-400 font-bold">
            <span className="w-2 h-2 bg-emerald-400 inline-block" />
            YEŞİL: Sıradaki Görev
          </span>
          <span className="flex items-center gap-1.5 text-red-400">
            <span className="w-2 h-2 bg-red-500 inline-block" />
            KIRMIZI: Kilitli
          </span>
          <span className="flex items-center gap-1.5 text-yellow-300">
            <span className="w-2 h-2 bg-yellow-300 inline-block" />
            SARI: Tamamlandı
          </span>
          <span className="flex items-center gap-1.5 text-cyan-300">
            <span className="w-2 h-2 bg-cyan-300 inline-block" />
            MAVİ: Sürekli Yan Bakım
          </span>
        </div>

        <div className="text-slate-300">
          {currentActiveTask ? (
            <span>
              Sıradaki:{' '}
              <strong className="text-emerald-400">
                [{currentActiveTask.code} {currentActiveTask.shortLabel}]
              </strong>{' '}
              ({completedIds.length}/{TASK_SEQUENCE.length})
            </span>
          ) : (
            <strong className="text-yellow-300">
              TÜM GÖREVLER TAMAMLANDI (8/8) — DÜNYA&apos;YA İNİŞ AÇIK!
            </strong>
          )}
        </div>
      </div>

      {/* Side-View 2D Platformer Station Hull */}
      <div className="w-full max-w-[1160px] overflow-x-auto border border-slate-700 bg-[#070b19] shadow-2xl">
        <div
          style={{ width: `${ROOM_W}px`, height: `${ROOM_H}px` }}
          className="relative mx-auto overflow-hidden"
        >
          {/* Panoramic Orbital Window showing live moving 3D ASCII Starfield */}
          <div
            style={{ left: `${ROOM_W / 2 - 170}px`, top: '26px', width: '340px', height: '148px' }}
            className="absolute border-2 border-slate-700 bg-[#03050d] overflow-hidden"
          >
            <OrbitalWindowStarfield width={340} height={148} />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 grid grid-cols-3"
            >
              <div className="border-r border-slate-800/70" />
              <div className="border-r border-slate-800/70" />
              <div />
            </div>
            <div className="pointer-events-none absolute bottom-1 right-2 text-[9px] tracking-[0.25em] text-slate-500">
              YÖRÜNGE PENCERESİ
            </div>
          </div>

          {/* Platforms */}
          {PLATFORMS.map((plat) => (
            <div
              key={plat.id}
              style={{
                left: `${plat.x}px`,
                top: `${plat.y}px`,
                width: `${plat.w}px`,
              }}
              className="absolute"
            >
              <div className="h-2 border-t-2 border-slate-400 bg-slate-800/70" />
            </div>
          ))}

          {/* 8 Sequential Main Task Machines (Green / Red / Yellow) */}
          {TASK_SEQUENCE.map((obj, idx) => {
            const taskState = getTaskState(obj, idx);
            const isNear = nearbyObjId === obj.id;

            const labelClass =
              taskState === 'active'
                ? 'text-emerald-300 border border-emerald-400/70 bg-emerald-950/70 px-1.5 py-0.5 font-bold'
                : taskState === 'done'
                ? 'text-yellow-300 border border-yellow-400/50 bg-yellow-950/50 px-1.5 py-0.5'
                : 'text-red-400/90 border border-red-500/40 bg-red-950/40 px-1.5 py-0.5';

            const asciiColorClass =
              taskState === 'active'
                ? 'text-emerald-400 drop-shadow-[0_0_8px_rgba(52,211,153,0.45)]'
                : taskState === 'done'
                ? 'text-yellow-300'
                : 'text-red-500/85';

            return (
              <div
                key={obj.id}
                onClick={() => openObjectModal(obj)}
                style={{
                  left: `${obj.x}px`,
                  top: `${obj.y}px`,
                  transform: 'translate(-50%, -100%)',
                }}
                title={obj.title}
                className="absolute flex flex-col items-center cursor-pointer group"
              >
                {isNear ? (
                  <div
                    className={`mb-1 px-2 py-0.5 font-bold text-[10px] whitespace-nowrap ${
                      taskState === 'active'
                        ? 'bg-emerald-400 text-[#050814]'
                        : taskState === 'done'
                        ? 'bg-yellow-300 text-[#050814]'
                        : 'bg-red-500 text-white'
                    }`}
                  >
                    [E] {obj.code} {obj.shortLabel}
                  </div>
                ) : (
                  <div className={`mb-1 text-[9px] tracking-wider whitespace-nowrap ${labelClass}`}>
                    {taskState === 'done'
                      ? `✓ ${obj.code} ${obj.shortLabel}`
                      : taskState === 'active'
                      ? `► ${obj.code} ${obj.shortLabel}`
                      : `✕ ${obj.code} ${obj.shortLabel}`}
                  </div>
                )}

                <pre className={`ascii-art text-[10px] leading-[1.12] px-1 transition-colors ${asciiColorClass}`}>
                  {obj.ascii}
                </pre>
              </div>
            );
          })}

          {/* 3 Ongoing Side-Maintenance Machines (Cyan normally, pulsing Orange/Red when low!) */}
          {SIDE_MACHINES.map((side) => {
            const isNear = nearbyObjId === side.id;
            const isAlert =
              (side.vitalKey === 'o2Pressure' && o2Critical) ||
              (side.vitalKey === 'lineStability' && stabilityCritical) ||
              (side.vitalKey === 'cabinTemp' && tempCritical);

            return (
              <div
                key={side.id}
                onClick={() => openObjectModal(side)}
                style={{
                  left: `${side.x}px`,
                  top: `${side.y}px`,
                  transform: 'translate(-50%, -100%)',
                }}
                title={side.title}
                className={`absolute flex flex-col items-center cursor-pointer ${
                  isAlert ? 'animate-pulse' : ''
                }`}
              >
                {isNear ? (
                  <div
                    className={`mb-1 px-2 py-0.5 font-bold text-[10px] whitespace-nowrap ${
                      isAlert ? 'bg-orange-400 text-[#050814]' : 'bg-cyan-300 text-[#050814]'
                    }`}
                  >
                    [E] {side.shortLabel}
                  </div>
                ) : (
                  <div
                    className={`mb-1 text-[9px] tracking-wider whitespace-nowrap px-1.5 py-0.5 border ${
                      isAlert
                        ? 'border-orange-400 bg-orange-950/80 text-orange-300 font-bold'
                        : 'border-cyan-500/40 bg-cyan-950/40 text-cyan-300'
                    }`}
                  >
                    {isAlert ? `! ${side.shortLabel} !` : `~ ${side.shortLabel}`}
                  </div>
                )}

                <pre
                  className={`ascii-art text-[10px] leading-[1.12] px-1 ${
                    isAlert ? 'text-orange-400' : 'text-cyan-300/90'
                  }`}
                >
                  {side.ascii}
                </pre>
              </div>
            );
          })}

          {/* Walking + Upright Idle ASCII Character */}
          <div
            style={{
              left: `${player.x}px`,
              top: `${player.y}px`,
              transform: `translate(-50%, -100%) scaleX(${player.facing})`,
            }}
            className="absolute pointer-events-none z-20"
          >
            <pre
              style={{ fontSize: '3.4px', lineHeight: '3.4px' }}
              className="ascii-art text-cyan-200 font-bold"
            >
              {player.airborne
                ? WALKING_MAN_FRAMES[4]
                : player.walking
                ? WALKING_MAN_FRAMES[frameIdx]
                : IDLE_MAN_FRAMES[idleIdx]}
            </pre>
          </div>
        </div>
      </div>

      {/* Interaction Modal for BOTH Side-Maintenance Units & Main Sequential Machines */}
      {activeObj && activeObj.kind === 'side' && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <div className="w-full max-w-md border border-cyan-400 bg-[#070c1c] p-5 space-y-4 text-xs">
            <div className="flex items-center justify-between text-[10px] tracking-[0.2em] text-cyan-300">
              <span>SÜREKLİ BAKIM ÜNİTESİ</span>
              <span>● AKTİF</span>
            </div>

            <div className="text-sm font-bold text-white">{activeObj.title}</div>

            {activeObj.id === 'side_o2' && (
              <StoryGameGate
                key={activeObj.id}
                story={TASK_STORIES[activeObj.id]}
                onTypo={handleTypo}
                onFinal={() => {
                  triggerShake();
                  if (!previewPlaying) onPenaltyMinutes?.(penaltyRef.current);
                  onUpdateVitals((v) => ({ ...v, o2Pressure: 100 }));
                  closeObjectModal();
                }}
              >
                <OxygenPumpGame initialValue={vitals.o2Pressure} />
              </StoryGameGate>
            )}

            {activeObj.id === 'side_breaker' && (
              <StoryGameGate
                key={activeObj.id}
                story={TASK_STORIES[activeObj.id]}
                onTypo={handleTypo}
                onFinal={() => {
                  triggerShake();
                  if (!previewPlaying) onPenaltyMinutes?.(penaltyRef.current);
                  onUpdateVitals((v) => ({ ...v, lineStability: 100 }));
                  closeObjectModal();
                }}
              >
                <BreakerTimingGame onMiss={handleBreakerMiss} />
              </StoryGameGate>
            )}

            {activeObj.id === 'side_temp' && (
              <StoryGameGate
                key={activeObj.id}
                story={TASK_STORIES[activeObj.id]}
                onTypo={handleTypo}
                onFinal={() => {
                  triggerShake();
                  if (!previewPlaying) onPenaltyMinutes?.(penaltyRef.current);
                  onUpdateVitals((v) => ({ ...v, cabinTemp: 22.0 }));
                  closeObjectModal();
                }}
              >
                <ThermostatHoldGame
                  initialTemp={vitals.cabinTemp}
                  onMiss={handleTempMiss}
                />
              </StoryGameGate>
            )}

            <div className="flex justify-end pt-1">
              <button
                onClick={closeObjectModal}
                className="px-3 py-1.5 border border-slate-700 text-slate-300 hover:text-white cursor-pointer"
              >
                [ kapat ]
              </button>
            </div>
          </div>
        </div>
      )}

      {activeObj && activeObj.kind === 'main' && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <div
            className={`w-full max-w-md border bg-[#070c1c] p-5 space-y-4 text-xs ${
              activeModalState === 'active'
                ? 'border-emerald-400'
                : activeModalState === 'done'
                ? 'border-yellow-400/70'
                : 'border-red-500/70'
            }`}
          >
            <div className="flex items-center justify-between text-[10px] tracking-[0.2em]">
              <span className="text-slate-400">MAKİNE // {activeObj.code}</span>
              {activeModalState === 'active' && (
                <span className="text-emerald-400 font-bold">● SIRADAKİ GÖREV (YEŞİL)</span>
              )}
              {activeModalState === 'locked' && (
                <span className="text-red-400 font-bold">● KİLİTLİ (KIRMIZI)</span>
              )}
              {activeModalState === 'done' && (
                <span className="text-yellow-300 font-bold">● TAMAMLANDI (SARI)</span>
              )}
            </div>

            <div className="text-sm font-bold text-white">{activeObj.title}</div>

            {/* Block main task if a station vital is in RED critical state! */}
            {activeModalState === 'active' && anyVitalCritical && !previewPlaying ? (
              <div className="p-3 border border-orange-500/60 bg-orange-950/40 text-orange-200 space-y-2">
                <div className="font-bold text-orange-300">
                  ⚠ ARAÇ SABİTLERİ KRİTİK SEVİYENİN ALTINDA!
                </div>
                <p>
                  Ana göreve başlamadan önce yanıp sönen bakım ünitesine gidip değerleri güvenli
                  seviyeye çıkarın:
                </p>
                <ul className="list-disc list-inside text-[11px]">
                  {o2Critical && <li>O₂ Pompası (Basınç %30 altında!)</li>}
                  {stabilityCritical && <li>Yedek Şalter (Stabilite %30 altında!)</li>}
                  {tempCritical && <li>Termostat (Kabin sıcaklığı 14.5°C altında!)</li>}
                </ul>
              </div>
            ) : activeModalState === 'active' && taskPhase === 'setup' && !previewPlaying ? (
              <TaskSetupPanel
                simState={simState}
                taskId={activeObj.id}
                onConfirm={handleSetupConfirm}
              />
            ) : (activeModalState === 'active' || previewPlaying) &&
              activeObj.id === 'calibrate' ? (
              <StoryGameGate
                key={activeObj.id}
                story={TASK_STORIES.calibrate}
                onTypo={handleTypo}
                onFinal={finishMainTask}
              >
                <StardewCalibrationGame />
              </StoryGameGate>
            ) : (activeModalState === 'active' || previewPlaying) &&
              activeObj.id !== 'calibrate' ? (
              <TerminalTypingGame
                key={activeObj.id}
                story={TASK_STORIES[activeObj.id]}
                onTypo={handleTypo}
                onSuccess={finishMainTask}
              />
            ) : (
              <>
                <pre
                  className={`ascii-art text-[10px] leading-[1.15] bg-[#040712] border border-slate-800 p-3 text-center overflow-x-auto ${
                    activeModalState === 'active'
                      ? 'text-emerald-400'
                      : activeModalState === 'done'
                      ? 'text-yellow-300'
                      : 'text-red-400'
                  }`}
                >
                  {activeObj.ascii}
                </pre>

                {activeModalState === 'locked' && currentActiveTask && (
                  <div className="p-2.5 border border-red-500/40 bg-red-950/30 text-red-200">
                    Bu görev şu an yapılamaz! Görevler sırayla ilerler — önce yeşil yanan{' '}
                    <strong className="text-emerald-300">
                      [{currentActiveTask.code} {currentActiveTask.shortLabel}]
                    </strong>{' '}
                    makinesini tamamlamalısınız.
                  </div>
                )}

                {activeModalState === 'done' && (
                  <div className="p-2.5 border border-yellow-400/40 bg-yellow-950/30 text-yellow-200">
                    Bu görev zaten tamamlandı.{' '}
                    {currentActiveTask
                      ? `Sıradaki yeşil görev: [${currentActiveTask.code} ${currentActiveTask.shortLabel}].`
                      : "Tüm görevler bitti! Dış uzaya dönüp Dünya'ya inebilirsiniz."}
                  </div>
                )}
              </>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <div>
                {!previewPlaying &&
                  activeModalState !== 'active' &&
                  activeObj.kind === 'main' && (
                    <button
                      onClick={() => setPreviewPlaying(true)}
                      className="px-2.5 py-1.5 border border-cyan-500/40 text-cyan-300 hover:bg-cyan-950/40 text-[11px] cursor-pointer"
                    >
                      [ ⚙ sadece oyunu dene ]
                    </button>
                  )}
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={closeObjectModal}
                  className="px-3 py-1.5 border border-slate-700 text-slate-300 hover:text-white cursor-pointer"
                >
                  [ kapat ]
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
