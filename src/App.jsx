import React, { useEffect, useRef, useState } from 'react';
import AsciiRotatingGalaxy from './components/AsciiRotatingGalaxy';
import AsciiStarfield from './components/AsciiStarfield';
import Ascii3DObject from './components/Ascii3DObject';
import DiagnosticsPanel from './components/DiagnosticsPanel';
import StationPlatformerView, { TASK_SEQUENCE } from './components/StationPlatformerView';
import { DESCENT_SECTIONS } from './data/descentSections';
import { playJingleAlarm } from './utils/alarm';
import {
  createInitialState,
  executeCommand,
  applyTimePenalty,
  checkLaunchReadiness,
  launchCapsule,
  formatSimClock,
  getOxygenRate,
} from './engine/simulation';

const INITIAL_VITALS = {
  o2Pressure: 86,
  lineStability: 82,
  cabinTemp: 21.0,
};

const CRITICAL_KEYS = ['o2Pressure', 'lineStability', 'cabinTemp'];

function isVitalCritical(vitals) {
  return vitals.o2Pressure < 30 || vitals.lineStability < 30 || vitals.cabinTemp < 14.5;
}

function MissionBriefing({ onClose }) {
  return (
    <div className="fixed inset-0 z-[60] bg-black/85 flex items-center justify-center p-4">
      <div className="w-full max-w-2xl border border-emerald-500/50 bg-[#070c1c] shadow-[0_0_40px_rgba(16,185,129,0.15)] p-5 space-y-4 text-xs max-h-[92vh] overflow-y-auto">
        <div className="flex items-center justify-between">
          <span className="text-[10px] tracking-[0.3em] text-emerald-300">
            GÖREV BRİFİNGİ // AURORA-26
          </span>
          <span className="text-[10px] text-slate-500">24 Ara 2026 · 22:00 UTC</span>
        </div>

        <p className="text-slate-300 leading-relaxed text-[11px]">
          Dört astronot Noel&apos;i aileleriyle geçirmek için Dünya&apos;ya dönmek istiyor — ama
          kritik sistemler arızalı ve otomatik kalkış kilitli. Sen Dünya&apos;daki acil durum görev
          kontrol ekibisin.
        </p>

        <div className="grid sm:grid-cols-2 gap-3">
          <div className="border border-slate-800 p-3 space-y-1.5 text-[11px] text-slate-300">
            <div className="text-[10px] tracking-wider text-cyan-300">
              ROBOTLAR — DOĞRU UZMANLIĞI SEÇ
            </div>
            <div>⚡ <strong>SPARK</strong> — Elektrik &amp; Güç (sigorta, kart, telsiz)</div>
            <div>🔧 <strong>PATCH</strong> — Mekanik &amp; Yaşam (filtre, kilit/conta)</div>
            <div>🔭 <strong>SCOUT</strong> — Tarama &amp; Kalibrasyon (tarayıcı, jiroskop, doğrulama)</div>
          </div>
          <div className="border border-slate-800 p-3 space-y-1.5 text-[11px] text-slate-300">
            <div className="text-[10px] tracking-wider text-amber-300">
              KAYNAKLAR — HER GÖREV HARCAR
            </div>
            <div>⏱ <strong>360 dk</strong> limit — dönüş yolculuğu 120 dk</div>
            <div>⚡ Enerji — kalkışta <strong>≥ 30</strong> kalmalı</div>
            <div>🫧 O₂ — kalkışta <strong>≥ 60</strong> kalmalı (yaşam destek onarılana dek 2/dk tükenir)</div>
            <div>🔋 Robot bataryası — <strong>yenilenmez</strong>, robotları bölüş</div>
          </div>
        </div>

        <div className="border border-orange-500/40 bg-orange-950/20 p-3 space-y-1 text-orange-200 text-[11px]">
          <div className="text-[10px] tracking-wider text-orange-300">
            DİKKAT — İSTASYON SÜREKLİ BOZULUYOR
          </div>
          O₂ basıncı, hat stabilitesi ve kabin sıcaklığı gerçek zamanlı düşer. %30 altına inen sabit
          ana görevleri KİLİTLER — yan bakım üniteleriyle (pompala / şalter / termostat) kurtar.
        </div>

        <div className="text-slate-400 text-[11px]">
          Kontroller: [A/D] yürü · [E] makineyi kullan · [SPACE] mini-oyun · NOVA sağ üstteki
          panelde ipuçları verir. Görevler sırayla ilerler — yeşil yanan makineye git.
        </div>

        <button
          onClick={onClose}
          className="w-full py-2.5 border border-emerald-400 bg-emerald-950/60 text-emerald-300 hover:bg-emerald-900/70 font-bold cursor-pointer"
        >
          [ brifingi onayla → göreve başla ]
        </button>
      </div>
    </div>
  );
}

function MissionDebrief({ sim, executedActions, criticalEvents }) {
  const m = sim.mission;
  const timeStar = m.elapsed_min <= 220;
  const disciplineStar = criticalEvents === 0;
  const bufferStar =
    sim.resources.energy_units >= 50 && sim.resources.oxygen_units >= 100;
  const starDefs = [
    { got: timeStar, label: 'HIZ', note: 'kalkışı 220 dk içinde tamamla' },
    { got: disciplineStar, label: 'DENGE', note: 'araç sabitlerini hiç kritik seviyeye düşürme' },
    { got: bufferStar, label: 'TAMPON', note: 'kalkışta ⚡ ≥ 50 ve O₂ ≥ 100 tut' },
  ];
  const count = starDefs.filter((s) => s.got).length;
  const titles = ['ÇATIRDAYAN GÖREV', 'KIL PAYI GÖREV', 'SAĞLAM GÖREV', 'KUSURSUZ GÖREV'];
  const earlyMin = 480 - (m.elapsed_min + m.return_duration_min);
  const fastLife = executedActions.includes('life_fast');
  const ecoLife = executedActions.includes('life_eco');

  return (
    <div className="mt-4 w-full max-w-xl border border-emerald-500/40 bg-[#070c1c]/95 p-4 space-y-2.5 text-xs">
      <div className="flex items-center justify-between">
        <span className="text-[10px] tracking-[0.25em] text-emerald-300">GÖREV DEBRIEFİ</span>
        <span className="text-yellow-300 font-bold tracking-widest">
          {titles[count]} {'★'.repeat(count)}
          {'☆'.repeat(3 - count)}
        </span>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {starDefs.map((s) => (
          <span
            key={s.label}
            title={s.note}
            className={`px-2 py-0.5 border ${
              s.got ? 'border-yellow-400/60 text-yellow-300' : 'border-slate-700 text-slate-500'
            }`}
          >
            {s.got ? '★' : '✩'} {s.label}
          </span>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-1.5 text-[11px] text-slate-300">
        <div className="border border-slate-800 px-2 py-1">
          ⏱ Görev süresi: <strong className="text-slate-100">{m.elapsed_min} dk</strong> / 360
        </div>
        <div className="border border-slate-800 px-2 py-1">
          🎁 Noel 06:00&apos;dan: <strong className="text-emerald-300">{earlyMin} dk erken</strong>
        </div>
        <div className="border border-slate-800 px-2 py-1">
          ⚡ Kalan enerji: <strong className="text-amber-300">{sim.resources.energy_units}</strong>
        </div>
        <div className="border border-slate-800 px-2 py-1">
          🫧 Kalan O₂: <strong className="text-sky-300">{sim.resources.oxygen_units}</strong>
        </div>
      </div>

      <div className="border border-slate-800 px-2 py-1.5 space-y-1 text-[11px] text-slate-300">
        <div className="text-[10px] tracking-wider text-slate-500">KARAR NOTLARI</div>
        {(fastLife || ecoLife) && (
          <div>
            • Yaşam destek onarımında{' '}
            {fastLife ? (
              <>
                <strong className="text-amber-300">HIZLI</strong> plan (30 dk, 35 ⚡): EKO&apos;ya
                göre 25 dk erken bitirdin ama 17 ⚡ + 50 O₂ fazla harcadın.
              </>
            ) : (
              <>
                <strong className="text-sky-300">EKO</strong> plan (55 dk, 18 ⚡): HIZLI&apos;ya göre
                17 ⚡ tasarruf ettin ama 25 dk geciktin ve 50 O₂ fazla tükettin.
              </>
            )}
          </div>
        )}
        <div>
          • İstasyon sabitleri{' '}
          {criticalEvents === 0
            ? 'hiç kritik seviyeye düşmedi — mürettebat hep güvendeydi.'
            : `${criticalEvents} kez kritik seviyeye düştü — mürettebat o an perilildeydi.`}
        </div>
        <div>
          • NOVA: &ldquo;
          {fastLife
            ? 'Yüksek tempo — disiplinli çalışma, mürettebat evine erken vardı.'
            : 'Dengeli tüketim — istasyon kapanışta hâlâ kaynaklıydı.'}
          &rdquo;
        </div>
      </div>
    </div>
  );
}

export default function App() {
  const [sim, setSim] = useState(() => createInitialState());
  const [stationOpen, setStationOpen] = useState(false);
  const [novaOpen, setNovaOpen] = useState(false);
  const [completedTaskIds, setCompletedTaskIds] = useState([]);
  const [vitals, setVitals] = useState(INITIAL_VITALS);
  const [displayedStep, setDisplayedStep] = useState(0);
  const [gateShake, setGateShake] = useState(false);
  const [toast, setToast] = useState(null);
  const [briefingSeen, setBriefingSeen] = useState(false);
  const [briefingOpen, setBriefingOpen] = useState(false);
  const [executedActions, setExecutedActions] = useState([]);
  const [criticalEvents, setCriticalEvents] = useState(0);
  const prevCriticalRef = useRef({ o2Pressure: false, lineStability: false, cabinTemp: false });

  const auroraAnchorRef = useRef(null);
  const simRef = useRef(sim);
  simRef.current = sim;

  const visibleSections = DESCENT_SECTIONS.slice(0, displayedStep);
  const currentStationKm =
    displayedStep === 0 ? 400 : DESCENT_SECTIONS[displayedStep - 1]?.endKm ?? 0;
  const allUnlocked = displayedStep >= DESCENT_SECTIONS.length;
  const nextTask = TASK_SEQUENCE[completedTaskIds.length] || null;
  const readiness = checkLaunchReadiness(sim);
  const departed = sim.mission.departed;
  const commsOk = sim.modules.find((m) => m.id === 'comms')?.status === 'nominal';

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 4200);
    return () => clearTimeout(t);
  }, [toast]);

  // Count rising edges of critical vitals for the final debrief; alarm jingle on each crossing
  useEffect(() => {
    let inc = 0;
    for (const k of CRITICAL_KEYS) {
      const limit = k === 'cabinTemp' ? 14.5 : 30;
      const now = vitals[k] < limit;
      if (now && !prevCriticalRef.current[k]) inc += 1;
      prevCriticalRef.current[k] = now;
    }
    if (inc > 0) {
      setCriticalEvents((c) => c + inc);
      playJingleAlarm();
    }
  }, [vitals]);

  // When station closes after new tasks, move Aurora-26 down to its latest completed point
  useEffect(() => {
    if (!stationOpen && completedTaskIds.length !== displayedStep) {
      setDisplayedStep(completedTaskIds.length);
      const timer = setTimeout(() => {
        auroraAnchorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 120);
      return () => clearTimeout(timer);
    }
  }, [stationOpen, completedTaskIds.length, displayedStep]);

  useEffect(() => {
    function onWheel(e) {
      if (allUnlocked || stationOpen) return;
      const atBottom =
        window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 24;
      if (atBottom && e.deltaY > 10) {
        setGateShake(true);
        setTimeout(() => setGateShake(false), 400);
      }
    }
    window.addEventListener('wheel', onWheel, { passive: true });
    return () => window.removeEventListener('wheel', onWheel);
  }, [allUnlocked, stationOpen]);

  function handleExecuteTask(botId, actionId, taskId, penaltyMin = 0) {
    const expectedNext = TASK_SEQUENCE[completedTaskIds.length];
    if (!expectedNext || expectedNext.id !== taskId) return;

    const res = executeCommand(simRef.current, botId, actionId);
    if (!res.ok) {
      setToast({ type: 'error', msg: res.reason });
      return;
    }
    let nextState = res.state;
    if (penaltyMin > 0) nextState = applyTimePenalty(nextState, penaltyMin);
    simRef.current = nextState;
    setSim(nextState);
    setCompletedTaskIds((prev) => (prev.includes(taskId) ? prev : [...prev, taskId]));
    setExecutedActions((prev) => (prev.includes(actionId) ? prev : [...prev, actionId]));
    const s = res.summary;
    setToast({
      type: 'ok',
      msg: `${s.botName}: "${s.actionName}" tamamlandı (-${s.durationMin} dk, -${s.energyCost}⚡, -${s.batteryCost}🔋, -${s.oxygenCost} O₂)${
        penaltyMin > 0 ? ` ⚠ hata cezası: +${penaltyMin} dk` : ''
      }`,
    });
  }

  function handlePenaltyMinutes(minutes) {
    if (minutes > 0) setSim((s) => applyTimePenalty(s, minutes));
  }

  function handleLaunch() {
    const res = launchCapsule(sim);
    if (!res.ok) {
      setToast({ type: 'error', msg: res.reason });
      return;
    }
    setSim(res.state);
  }

  function handleResetAll() {
    setSim(createInitialState());
    setCompletedTaskIds([]);
    setDisplayedStep(0);
    setVitals(INITIAL_VITALS);
    setToast(null);
    setExecutedActions([]);
    setCriticalEvents(0);
    prevCriticalRef.current = { o2Pressure: false, lineStability: false, cabinTemp: false };
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  return (
    <div className="min-h-screen bg-[#050814] text-slate-200 overflow-x-hidden select-none relative">
      <AsciiStarfield />

      {/* Compact Mission HUD */}
      <div className="fixed top-3 right-3 z-30 flex flex-wrap items-center justify-end gap-1.5 text-[11px] max-w-[95vw]">
        <span className="px-2 py-1 bg-[#050814]/90 border border-slate-800 text-slate-300">
          🕒 {formatSimClock(sim.meta.as_of, sim.mission.elapsed_min)} (kalan{' '}
          {sim.mission.departure_deadline_min - sim.mission.elapsed_min} dk)
        </span>
        <span className="px-2 py-1 bg-[#050814]/90 border border-slate-800 text-amber-300">
          ⚡ {sim.resources.energy_units}
        </span>
        <span className="px-2 py-1 bg-[#050814]/90 border border-slate-800 text-sky-300">
          🫧 {sim.resources.oxygen_units} (-{getOxygenRate(sim)}/dk)
        </span>
        <span className="px-2 py-1 bg-[#050814]/90 border border-slate-800 text-slate-300">
          {currentStationKm} KM ({completedTaskIds.length}/8)
        </span>
        <button
          onClick={() => setNovaOpen((v) => !v)}
          className="px-2 py-1 bg-[#050814]/90 border border-indigo-500/50 text-indigo-300 hover:text-white cursor-pointer"
        >
          [ NOVA & SENSÖRLER ]
        </button>
        <button
          onClick={handleResetAll}
          className="px-2 py-1 bg-[#050814]/90 border border-slate-800 text-slate-400 hover:text-white cursor-pointer"
        >
          [ ↺ sıfırla ]
        </button>
      </div>

      {/* NOVA & Sensors Drawer */}
      {novaOpen && (
        <div className="fixed inset-0 z-40 bg-black/60" onClick={() => setNovaOpen(false)}>
          <div
            onClick={(e) => e.stopPropagation()}
            className="absolute right-0 top-0 h-full w-full max-w-4xl overflow-y-auto bg-[#050814] border-l border-slate-800 pt-14"
          >
            <button
              onClick={() => setNovaOpen(false)}
              className="absolute top-3 left-4 text-[11px] text-slate-400 hover:text-white cursor-pointer"
            >
              [ × kapat ]
            </button>
            <DiagnosticsPanel state={sim} />
          </div>
        </div>
      )}

      {/* Action feedback toast */}
      {toast && (
        <div
          className={`fixed top-14 left-1/2 -translate-x-1/2 z-[70] max-w-xl px-4 py-2 text-xs border ${
            toast.type === 'error'
              ? 'bg-red-950/95 border-red-500 text-red-100'
              : 'bg-emerald-950/95 border-emerald-500 text-emerald-100'
          }`}
        >
          {toast.msg}
        </div>
      )}

      <div className="relative z-10 max-w-7xl mx-auto">
        <div className="relative pt-14 pb-4 flex flex-col items-center">
          <div className="text-[10px] tracking-[0.35em] text-slate-500 bg-[#050814] px-3 py-0.5 z-10">
            BAŞLANGIÇ YÖRÜNGESİ // 400 KM
          </div>
          {displayedStep > 0 && (
            <button
              onClick={() =>
                auroraAnchorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })
              }
              className="mt-2 text-[11px] text-cyan-400/80 hover:text-cyan-300 cursor-pointer"
            >
              [ ↓ aurora-26&apos;nın konumuna ({currentStationKm} km) in ]
            </button>
          )}
          <div className="absolute top-20 right-[4%] sm:right-[8%] pointer-events-none opacity-90">
            <AsciiRotatingGalaxy cols={34} rows={18} radius={12} count={1000} cellW={6} cellH={11} />
          </div>
        </div>

        {visibleSections.length > 0 && (
          <div className="relative w-full">
            <div
              aria-hidden="true"
              className="absolute left-1/2 -translate-x-1/2 top-0 bottom-0 border-l border-dashed border-slate-700/80"
            />
            {visibleSections.map((sec) => (
              <section
                key={sec.id}
                style={{ height: `${sec.heightPx}px` }}
                className="relative w-full border-t border-slate-900/70"
              >
                <div className="pt-2 flex justify-center">
                  <span className="bg-[#050814] px-3 py-0.5 text-[10px] tracking-[0.25em] text-yellow-300/75">
                    ✓ {sec.taskCode} TAMAMLANDI ({sec.startKm} → {sec.endKm} KM)
                  </span>
                </div>
                {sec.objects.map((obj) => (
                  <div
                    key={obj.id}
                    style={{ top: `${obj.top}px` }}
                    className={`absolute ${obj.sideClass} pointer-events-none opacity-90`}
                  >
                    <Ascii3DObject
                      preset={obj.preset}
                      cols={obj.cols}
                      rows={obj.rows}
                      cellW={6}
                      cellH={11}
                      rotSpeed={obj.rotSpeed}
                      baseTilt={obj.baseTilt}
                      shortRamp={obj.shortRamp}
                      crescentLight={obj.crescentLight}
                    />
                  </div>
                ))}
              </section>
            ))}
          </div>
        )}

        {/* Aurora-26 at its latest completed position */}
        <div ref={auroraAnchorRef} className="relative pt-6 pb-4 flex flex-col items-center scroll-mt-24">
          {displayedStep > 0 && (
            <pre className="ascii-art text-xs text-cyan-400/70 leading-tight mb-2">{`|\n|\nv`}</pre>
          )}
          <button
            onClick={() => {
              if (departed) return;
              setStationOpen(true);
              if (!briefingSeen) setBriefingOpen(true);
            }}
            className="group flex flex-col items-center cursor-pointer focus:outline-none"
          >
            <div className="text-[11px] tracking-[0.25em] text-emerald-300 group-hover:text-white transition-colors mb-1 bg-[#050814]/90 px-3 py-1 border border-emerald-500/40 group-hover:border-emerald-400">
              {departed
                ? `[ AURORA-26 // KAPSÜL AYRILDI ]`
                : `[ AURORA-26 (${currentStationKm} KM) // İSTASYONA GİRMEK İÇİN TIKLA ]`}
            </div>
            <div className="transition-transform duration-300 group-hover:scale-[1.03]">
              <Ascii3DObject
                preset="station"
                cols={68}
                rows={28}
                cellW={7}
                cellH={12}
                rotSpeed={[0.08, 0.42, 0.12]}
                baseTilt={[-0.38, 0.25, 0.08]}
              />
            </div>
          </button>
        </div>

        {!allUnlocked ? (
          <div className="pb-24 pt-2 flex flex-col items-center text-center">
            <div className={`space-y-2.5 ${gateShake ? 'animate-shake' : ''}`}>
              <pre className="ascii-art text-xs text-red-400/90">{`══════╡ KİLİT: ${currentStationKm} KM // DAHA AŞAĞI İNİLEMEZ ╞══════`}</pre>
              {nextTask && (
                <div className="text-xs text-slate-400">
                  İnişe devam etmek için Aurora-26&apos;ya tıklayıp sıradaki yeşil görevi tamamlayın:{' '}
                  <strong className="text-emerald-400">
                    [{nextTask.code} {nextTask.shortLabel}]
                  </strong>
                </div>
              )}
            </div>
          </div>
        ) : !departed ? (
          /* Launch readiness check before final descent */
          <div className="pb-24 pt-2 flex flex-col items-center">
            <div className="w-full max-w-lg border border-emerald-500/40 bg-[#070c1c]/95 p-4 space-y-2 text-xs">
              <div className="text-[10px] tracking-[0.25em] text-emerald-300">
                KAPSÜL AYRILIŞ KONTROL LİSTESİ
              </div>
              {readiness.items.map((it) => (
                <div
                  key={it.id}
                  className={`px-2 py-1 border ${
                    it.passed
                      ? 'border-emerald-500/30 text-emerald-200'
                      : 'border-red-500/40 text-red-200'
                  }`}
                >
                  {it.passed ? '✓' : '✕'} {it.label}
                </div>
              ))}
              <button
                onClick={handleLaunch}
                disabled={!readiness.canLaunch}
                className={`w-full mt-2 py-2 font-bold border ${
                  readiness.canLaunch
                    ? 'border-emerald-400 bg-emerald-950/60 text-emerald-200 hover:bg-emerald-900/70 cursor-pointer'
                    : 'border-slate-700 text-slate-500 cursor-not-allowed'
                }`}
              >
                {readiness.canLaunch
                  ? "[ KAPSÜLÜ AYIR — DÜNYA'YA İNİŞ (120 DK) ]"
                  : '[ KOŞULLAR SAĞLANMADAN AYRILAMAZ — ↺ SIFIRLA ]'}
              </button>
            </div>
          </div>
        ) : (
          <div className="pb-20 pt-2 flex flex-col items-center">
            <pre className="ascii-art text-xs text-emerald-400 leading-tight text-center mb-1">{`\\  |  /
 \\ | /
  \\|/
   v`}</pre>
            <Ascii3DObject
              preset="earth"
              cols={52}
              rows={26}
              cellW={7}
              cellH={12}
              rotSpeed={[0, 0, 0.32]}
              baseTilt={[-1.35, 0.22, 0]}
            />
            <div className="mt-3 text-xs tracking-[0.35em] text-emerald-300 font-bold">
              DÜNYA // 0 KM — MUTLU NOELLER, EVE HOŞ GELDİNİZ!
            </div>
            <div className="mt-2 text-[11px] text-slate-300 text-center">
              Ayrılış: {formatSimClock(sim.meta.as_of, sim.mission.elapsed_min)} · Varış:{' '}
              <strong className="text-emerald-300">{sim.mission.arrival_clock}</strong> (son tarih 25 Ara
              06:00 UTC) · Kalan ⚡ {sim.resources.energy_units} · 🫧 {sim.resources.oxygen_units}
            </div>

            <MissionDebrief
              sim={sim}
              executedActions={executedActions}
              criticalEvents={criticalEvents}
            />

            <div className="mt-4 w-full max-w-xl space-y-1.5 text-xs">
              {sim.crew.map((c) => (
                <div key={c.id} className="px-3 py-1.5 border border-slate-800 bg-[#070c1c]/90">
                  <span className="text-amber-300 font-bold">{c.name}</span>{' '}
                  <span className="text-slate-500">({c.role})</span>:{' '}
                  <span className={commsOk ? 'text-emerald-200' : 'text-slate-400'}>
                    &ldquo;{c.family_message}&rdquo;
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {stationOpen && (
        <StationPlatformerView
          completedIds={completedTaskIds}
          vitals={vitals}
          onUpdateVitals={setVitals}
          simState={sim}
          onExecuteTask={handleExecuteTask}
          onPenaltyMinutes={handlePenaltyMinutes}
          onClose={() => setStationOpen(false)}
          onOpenBriefing={() => {
            setBriefingOpen(true);
            setBriefingSeen(true);
          }}
        />
      )}

      {!departed && isVitalCritical(vitals) && (
        <div className="fixed inset-0 z-[55] pointer-events-none animate-red-flash" />
      )}

      {briefingOpen && (
        <MissionBriefing
          onClose={() => {
            setBriefingOpen(false);
            setBriefingSeen(true);
          }}
        />
      )}
    </div>
  );
}
