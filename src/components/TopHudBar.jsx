import React from 'react';
import { RotateCcw, Activity, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { formatSimClock, getOxygenRate } from '../engine/simulation';

export default function TopHudBar({
  state,
  currentAltitudeKm,
  feedback,
  onClearFeedback,
  showDiagnostics,
  onToggleDiagnostics,
  onReset,
}) {
  const simClock = formatSimClock(state.meta.as_of, state.mission.elapsed_min);
  const remainingMin = state.mission.departure_deadline_min - state.mission.elapsed_min;
  const o2Rate = getOxygenRate(state);
  const energyLow = state.resources.energy_units < state.resources.minimum_energy_at_departure + 25;
  const oxygenLow = state.resources.oxygen_units < state.resources.minimum_oxygen_at_departure + 40;

  return (
    <header className="sticky top-0 z-50 backdrop-blur-md bg-[#050814]/90 border-b border-slate-800">
      <div className="max-w-6xl mx-auto px-3 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
        {/* Station Title & Live Altitude */}
        <div className="flex items-center gap-3">
          <span className="font-pixel text-sm sm:text-base text-emerald-300 tracking-wide">
            🎄 AURORA-26
          </span>
          <span className="px-2 py-1 rounded bg-slate-900 border border-cyan-500/30 text-cyan-300 font-bold">
            İRTİFA: {currentAltitudeKm} KM
          </span>
        </div>

        {/* Simulation Clock & Vital Resources */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="px-2.5 py-1 rounded bg-slate-900 border border-slate-700 text-slate-200">
            🕒 <span className="font-bold">{simClock}</span>{' '}
            <span className="text-slate-400">(Kalan: {remainingMin} dk)</span>
          </div>

          <div
            className={`px-2.5 py-1 rounded border font-bold ${
              energyLow
                ? 'bg-red-950/60 border-red-500/60 text-red-300'
                : 'bg-slate-900 border-amber-500/30 text-amber-300'
            }`}
            title="Ayrılış için minimum 30 birim enerji kalmalıdır"
          >
            ⚡ Enerji: {state.resources.energy_units}{' '}
            <span className="font-normal text-[11px] opacity-75">(min 30)</span>
          </div>

          <div
            className={`px-2.5 py-1 rounded border font-bold ${
              oxygenLow
                ? 'bg-red-950/60 border-red-500/60 text-red-300'
                : 'bg-slate-900 border-sky-500/30 text-sky-300'
            }`}
            title="Ayrılış için minimum 60 birim oksijen kalmalıdır"
          >
            🫧 O₂: {state.resources.oxygen_units}{' '}
            <span
              className={`font-normal text-[11px] px-1 rounded ${
                o2Rate === 2 ? 'bg-red-500/20 text-red-300' : 'bg-emerald-500/20 text-emerald-300'
              }`}
            >
              -{o2Rate}/dk
            </span>
          </div>

          <button
            onClick={onToggleDiagnostics}
            className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 border border-slate-600 text-slate-200 flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <Activity className="w-3.5 h-3.5 text-cyan-400" />
            <span>{showDiagnostics ? 'Teşhisi Gizle' : 'Sensör & Botlar'}</span>
          </button>

          <button
            onClick={onReset}
            className="px-2.5 py-1 rounded bg-red-950/50 hover:bg-red-900/60 border border-red-500/40 text-red-200 flex items-center gap-1 cursor-pointer transition-colors"
            title="Simülasyonu başlangıç durumuna sıfırla"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Sıfırla</span>
          </button>
        </div>
      </div>

      {/* High-Contrast Alert / Action Feedback Banner */}
      {feedback && (
        <div
          className={`border-t px-4 py-2 text-xs flex items-center justify-between gap-3 ${
            feedback.type === 'error'
              ? 'bg-red-950/95 border-red-500 text-red-100'
              : 'bg-emerald-950/95 border-emerald-500 text-emerald-100'
          }`}
        >
          <div className="max-w-6xl mx-auto w-full flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 font-medium">
              {feedback.type === 'error' ? (
                <AlertTriangle className="w-4 h-4 text-red-400 shrink-0" />
              ) : (
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              )}
              <span>{feedback.message}</span>
            </div>
            <button
              onClick={onClearFeedback}
              className="px-2 py-0.5 rounded bg-black/30 hover:bg-black/50 text-[11px] cursor-pointer shrink-0"
            >
              Kapat
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
